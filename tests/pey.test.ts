import { handle } from "../supabase/functions/crear-cobro/handler.ts";

const comercio = crypto.randomUUID(), intento = crypto.randomUUID();
const clabe = "032180000118359719";
const config = {
  apiKey: "fixture",
  clabe,
  successUrl: "https://example.org/ok",
  backUrl: "https://example.org/back",
};

async function run(tipo: string, scenario = "") {
  const calls: string[] = [];
  const bodies: Record<string, unknown>[] = [];
  const env: Record<string, string> = {
    SUPABASE_URL: "https://test.invalid",
    PEY_COMERCIOS: JSON.stringify({
      [comercio]: scenario === "missing"
        ? null
        : scenario === "defaults"
        ? { clabe, apiKey: "fixture" }
        : config,
    }),
  };
  const demo = scenario.startsWith("demo");
  if (scenario === "demo") {
    env["PEY_DEMO_" + comercio.replaceAll("-", "")] = "demo-key";
  }
  const req = new Request("https://test.invalid", {
    method: "POST",
    headers: scenario === "anonymous" ? {} : { Authorization: "Bearer test" },
    body: JSON.stringify({
      comercio,
      intento,
      parte: scenario.startsWith("split") ? comercio : undefined,
      centavos: scenario === "zero"
        ? 0
        : demo && scenario !== "demo-limit"
        ? 1
        : 1234,
      concepto: "Café",
      tipo,
    }),
  });
  const mock = async (input: RequestInfo | URL, options?: RequestInit) => {
    const path = new URL(String(input)).pathname;
    if (
      path === "/codi/qr" && demo &&
      new Headers(options?.headers).get("Authorization") !== "Bearer demo-key"
    ) throw Error("wrong key");
    calls.push(path);
    bodies.push(JSON.parse(String(options?.body ?? "{}")));
    if (path === "/auth/v1/user") {
      return Response.json({ id: crypto.randomUUID() });
    }
    if (path === "/rest/v1/comercios") {
      return Response.json(
        scenario === "foreign" ? [] : [{
          es_demo: demo,
          clabe: demo
            ? "012180015826225713"
            : scenario === "changed"
            ? "other"
            : clabe,
        }],
      );
    }
    if (path.endsWith("reservar_parte_pey")) {
      return Response.json({}, {
        status: scenario === "split-duplicate" ? 409 : 200,
      });
    }
    if (path.endsWith("reservar_solicitud_pey")) {
      return Response.json({}, {
        status: scenario === "duplicate" ? 409 : 200,
      });
    }
    if (path === "/rest/v1/solicitudes") {
      return Response.json([{ id: intento, cuenta_id: comercio }]);
    }
    if (path === "/rest/v1/cuentas") return Response.json([{ id: comercio }]);
    if (scenario === "disabled" || scenario === "split-disabled") {
      return Response.json({
        error: {
          type: "INVALID_STATE",
          message: "API key does not have CoDi enabled",
        },
      }, { status: 400 });
    }
    if (scenario === "timeout") throw Error();
    return Response.json({
      id: "ref",
      url: "https://example.org/pay",
      qrImage: "png",
    });
  };
  const response = await handle(req, (k) => env[k], mock as typeof fetch);
  return {
    calls,
    bodies,
    status: response.status,
    data: await response.json(),
  };
}
for (const tipo of ["qr", "enlace"]) {
  Deno.test(tipo + " convierte centavos y guarda referencia", async () => {
    const { calls, bodies, status, data } = await run(tipo);
    if (
      status !== 200 ||
      calls[3] !== (tipo === "qr" ? "/codi/qr" : "/payment-link/create") ||
      bodies[3].amount !== 12.34 || bodies[4].referencia_pey !== "ref" ||
      (tipo === "qr"
        ? data.imagen !== "png"
        : data.enlace !== "https://example.org/pay")
    ) {
      throw Error("Contrato incorrecto");
    }
  });
}
for (
  const scenario of [
    "anonymous",
    "zero",
    "foreign",
    "missing",
    "changed",
    "duplicate",
  ]
) {
  Deno.test(scenario, async () => {
    const { calls, status } = await run("qr", scenario);
    if (
      status < 400 || calls.some((path) => path.startsWith("/codi"))
    ) throw Error("Acceso incorrecto");
  });
}
Deno.test("Ante una respuesta incierta se solicita revisión", async () => {
  const { status, bodies } = await run("qr", "timeout");
  if (status !== 502 || bodies[4].estado !== "en_revision") throw Error();
});

Deno.test("Enlace con las dos páginas de retorno predeterminadas", async () => {
  const { status, bodies } = await run("enlace", "defaults");
  const root = "https://test.invalid/functions/v1/retorno-pey/";
  if (
    status !== 200 || bodies[3].successUrl !== root + "regreso" ||
    bodies[3].backUrl !== root + "cancelacion"
  ) throw Error();
});

Deno.test("CoDi inactivo cancela la solicitud y su cuenta", async () => {
  const { data, bodies, status } = await run("qr", "disabled");
  if (
    status !== 409 || data.error !== "codi_inactivo" ||
    bodies[4].estado !== "cancelada" || bodies[5].estado !== "cancelada"
  ) throw Error();
});

Deno.test("La demo usa una clave separada y un centavo", async () => {
  const { status, bodies } = await run("qr", "demo");
  if (status !== 200 || bodies[3].amount !== 0.01) throw Error();
});
for (const scenario of ["demo-limit", "demo-missing"]) {
  Deno.test(scenario, async () => {
    const { status, calls } = await run("qr", scenario);
    if (
      status !== (scenario === "demo-limit" ? 400 : 409) || calls.length !== 2
    ) {
      throw Error();
    }
  });
}

for (const type of ["qr", "enlace"]) {
  Deno.test(
    "Conserva " + type + " de una parte al retomar la cuenta",
    async () => {
      const { calls, bodies, status, data } = await run(type, "split");
      if (
        status !== 200 || !calls[2].endsWith("reservar_parte_pey") ||
        bodies[2].parte !== comercio ||
        JSON.stringify(bodies[4].entrega) !== JSON.stringify(data)
      ) throw Error();
    },
  );
}
Deno.test("No emite una segunda solicitud para la misma parte", async () => {
  const { status, calls } = await run("qr", "split-duplicate");
  if (status !== 409 || calls.length !== 3) throw Error();
});
Deno.test("Un rechazo por CoDi inactivo no cancela toda la cuenta dividida", async () => {
  const { calls, status } = await run("qr", "split-disabled");
  if (status !== 409 || calls.includes("/rest/v1/cuentas")) throw Error();
});
