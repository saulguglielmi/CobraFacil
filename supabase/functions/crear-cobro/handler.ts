type Env = (name: string) => string | undefined;
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function https(value: unknown): value is string {
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}

export async function handle(req: Request, env: Env, send = fetch) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (req.method !== "POST") return fail("metodo", 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return fail("sesion", 401);
  const base = env("SUPABASE_URL");
  const headers = { authorization, apikey: env("SUPABASE_ANON_KEY")! };
  let reserved = false;
  const service = env("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = (path: string, body: unknown, method = "POST") =>
    send(base + "/rest/v1/" + path, {
      method,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
      headers: {
        apikey: service,
        Authorization: "Bearer " + service,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
    });
  let requestPath = "";
  try {
    const auth = await send(base + "/auth/v1/user", { headers });
    if (!auth.ok) return fail("sesion", 401);
    const { id: propietario } = await auth.json();
    const body = await req.json().catch(() => null);
    const { intento, comercio, centavos, concepto, tipo, parte } = body ?? {};
    if (
      typeof comercio !== "string" || typeof intento !== "string" ||
      (parte !== undefined &&
        (typeof parte !== "string" || !uuid.test(parte))) ||
      !uuid.test(comercio) || !uuid.test(intento) ||
      !Number.isSafeInteger(centavos) || centavos < 1 ||
      centavos > 99999999999 ||
      typeof concepto !== "string" || concepto.length > 40 ||
      (tipo !== "qr" && tipo !== "enlace")
    ) return fail("datos", 400);

    // La consulta usa el JWT del cliente para que se aplique RLS.
    const shops = await send(
      base + "/rest/v1/comercios?select=clabe,es_demo&id=eq." + comercio +
        "&propietario_id=eq." + propietario,
      { headers },
    );
    if (!shops.ok) return fail("consulta", 503);
    const [shop] = await shops.json();
    if (!shop) return fail("comercio", 403);
    if (shop.es_demo && (parte || centavos !== 1)) {
      return fail("limite_demo", 400);
    }
    const config = shop.es_demo
      ? {
        clabe: "012180015826225713",
        apiKey: env("PEY_DEMO_" + comercio.replaceAll("-", "")),
      }
      : JSON.parse(env("PEY_COMERCIOS") || "{}")[comercio];
    const returns = base + "/functions/v1/retorno-pey/";
    const successUrl = config?.successUrl || returns + "regreso";
    const backUrl = config?.backUrl || returns + "cancelacion";
    if (
      !config?.apiKey || !shop.clabe || config.clabe !== shop.clabe ||
      (tipo === "enlace" &&
        (!https(successUrl) || !https(backUrl)))
    ) {
      return fail("pendiente", 409);
    }
    const detalle = concepto.trim() || "Cobro";
    const reservation = await db(
      parte ? "rpc/reservar_parte_pey" : "rpc/reservar_solicitud_pey",
      {
        intento,
        comercio,
        propietario,
        destino: shop.clabe,
        centavos,
        ...(parte ? { parte } : { detalle }),
      },
    );
    if (!reservation.ok) {
      if (parte && [400, 409].includes(reservation.status)) {
        return fail("parte", 409);
      }
      return reservation.status === 409
        ? fail("revision", 409)
        : fail("reserva", 503);
    }
    reserved = true;
    requestPath = "solicitudes?id=eq." + intento + "&referencia_pey=is.null";
    const common = { amount: centavos / 100, metadata: { solicitud: intento } };
    const qr = tipo === "qr";
    const payload = qr
      ? { ...common, concept: detalle, generateImage: true }
      : {
        ...common,
        clientReferenceId: intento,
        successUrl,
        backUrl,
        isMultiplePayments: false,
        hasTip: false,
      };
    const result = await send(
      "https://api.pey.mx" + (qr ? "/codi/qr" : "/payment-link/create"),
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: "Bearer " + config.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
    if (result.status === 400) {
      const { error } = await result.json();
      if (
        error?.type === "INVALID_STATE" &&
        error.message === "API key does not have CoDi enabled"
      ) {
        const rejected = await db(requestPath + "&estado=eq.pendiente", {
          estado: "cancelada",
        }, "PATCH");
        if (!rejected.ok) throw Error();
        const [row] = await rejected.json();
        if (!row?.cuenta_id) throw Error();
        if (parte) return fail("codi_inactivo", 409);
        const closed = await db(
          "cuentas?id=eq." + row.cuenta_id + "&estado=eq.pendiente",
          { estado: "cancelada" },
          "PATCH",
        );
        if (!closed.ok || (await closed.json()).length !== 1) throw Error();
        return fail("codi_inactivo", 409);
      }
      throw Error();
    }
    if (!result.ok) throw Error();
    const data = await result.json();
    if (
      typeof data.id !== "string" || !data.id ||
      (qr
        ? typeof data.qrImage !== "string" || !data.qrImage
        : !https(data.url))
    ) throw Error();
    const entrega = qr ? { imagen: data.qrImage } : { enlace: data.url };
    const saved = await db(requestPath, {
      referencia_pey: data.id,
      ...(parte ? { entrega } : {}),
    }, "PATCH");
    if (!saved.ok || (await saved.json()).length !== 1) throw Error();
    return Response.json(entrega, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    if (!reserved) return fail("conexion", 503);
    await db(
      requestPath + "&estado=eq.pendiente",
      { estado: "en_revision" },
      "PATCH",
    ).catch(() => {});
    return fail("revision", 502);
  }
}
