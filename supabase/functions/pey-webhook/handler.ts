import { Webhook } from "npm:standardwebhooks@1.4.2";

const identifier = (s: unknown) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= 255;
const reply = (status: number) => new Response(null, { status });

function cents(value: unknown) {
  if (typeof value !== "number" || !/^\d+(\.\d{1,2})?$/.test(String(value))) {
    return null;
  }
  const n = Math.round(value * 100);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export async function receive(
  req: Request,
  env: (key: string) => string | undefined,
  send = fetch,
) {
  if (req.method !== "POST") return reply(405);
  const comercio = new URL(req.url).pathname.split("/").pop() ?? "";
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(comercio)) {
    return reply(404);
  }
  const eventId = req.headers.get("webhook-id");
  if (
    !identifier(eventId) || !req.headers.has("webhook-signature") ||
    !req.headers.has("webhook-timestamp")
  ) return reply(401);
  const secret = env("PEY_WEBHOOK_" + comercio.replaceAll("-", ""));
  if (!secret) return reply(503);
  if (Number(req.headers.get("content-length")) > 65536) return reply(413);
  let event;
  try {
    const raw = new Uint8Array(await req.arrayBuffer());
    if (raw.length > 65536) return reply(413);
    event = new Webhook(secret).verify(
      raw,
      Object.fromEntries(req.headers),
    ) as Record<string, unknown>;
  } catch {
    return reply(401);
  }
  if (!event || !identifier(event.type)) return reply(400);

  let reference, transaction, amount, external;
  let contexto: Record<string, unknown> = {};
  if (event.type === "codi.qr.payment_received") {
    reference = event.codiQrId;
    transaction = event.transactionId;
    amount = cents(event.amount);
    const metadata = event.metadata as {
      externalMetadata?: Record<string, unknown>;
    } | undefined;
    const meta = metadata?.externalMetadata;
    external = meta?.solicitud;
    contexto = {
      comercio: meta?.comercio, entorno: meta?.entorno,
      moneda: event.currency != null && event.currency !== "MXN" ? "invalida" : meta?.moneda,
    };
  } else if (event.type === "payment_link.status_updated") {
    if (event.status !== "PAID") return reply(204);
    if (
      event.remainingAmount !== 0 || !Array.isArray(event.transactions) ||
      event.transactions.length !== 1
    ) return reply(422);
    const tx = event.transactions[0];
    if (tx?.paymentMethod !== "CODI") return reply(422);
    reference = event.paymentLinkId;
    transaction = tx.transactionId;
    amount = cents(tx.amountBreakdown?.base ?? tx.amount);
    external = event.clientReferenceId;
    if (!identifier(external)) return reply(400);
  } else return reply(204);
  if (
    !identifier(reference) || !identifier(transaction) || !amount ||
    (external != null && !identifier(external))
  ) return reply(400);

  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) return reply(503);
  try {
    const saved = await send(
      env("SUPABASE_URL") + "/rest/v1/rpc/conciliar_codi",
      {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: {
          apikey: key,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          comercio,
          evento_id: eventId,
          referencia: reference,
          transaccion_id: transaction,
          importe: amount,
          contexto,
          solicitud_externa: external ?? null,
        }),
      },
    );
    if (!saved.ok) return reply(503);
    const state = await saved.json();
    // Si la referencia aún no se guardó, permitir que Pey reintente.
    return reply(
      ["confirmado", "duplicado", "revision"].includes(state) ? 200 : 503,
    );
  } catch {
    return reply(503);
  }
}
