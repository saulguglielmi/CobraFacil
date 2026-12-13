import { Webhook } from "npm:standardwebhooks@1.4.2";
import { receive } from "../supabase/functions/pey-webhook/handler.ts";

const secret = "whsec_" + btoa("test-very-long-secret-1234567890");
const shop = crypto.randomUUID();
const qr = {
  type: "codi.qr.payment_received",
  transactionId: "tx",
  amount: 0.29,
  codiQrId: "qr",
};
const link = {
  type: "payment_link.status_updated",
  status: "PAID",
  remainingAmount: 0,
  clientReferenceId: crypto.randomUUID(),
  paymentLinkId: "link",
  transactions: [{
    transactionId: "tx",
    paymentMethod: "CODI",
    amount: 13.2,
    amountBreakdown: { base: 13 },
  }],
};
async function run(event: unknown, mode = "") {
  const date = new Date(Date.now() - (mode === "old" ? 600000 : 0));
  const raw = JSON.stringify(event);
  const signature = new Webhook(secret).sign("msg", date, raw);
  const req = new Request("https://example.org/pey-webhook/" + shop, {
    method: "POST",
    body: mode === "modified" ? raw + " " : raw,
    headers: {
      "webhook-id": "msg",
      "webhook-timestamp": String(Math.floor(date.getTime() / 1000)),
      "webhook-signature": signature,
    },
  });
  const env: Record<string, string> = {
    SUPABASE_URL: "https://example.org",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    ["PEY_WEBHOOK_" + shop.replaceAll("-", "")]: mode === "wrong"
      ? "whsec_" + btoa("different")
      : secret,
  };
  let body: Record<string, unknown> | undefined;
  const res = await receive(
    req,
    (k) => env[k],
    (async (_: unknown, init: RequestInit) => {
      body = JSON.parse(String(init.body));
      return Response.json(mode === "unknown" ? "desconocida" : "confirmado");
    }) as typeof fetch,
  );
  return { status: res.status, body };
}
for (const mode of ["modified", "old", "wrong"]) {
  Deno.test("Rechaza " + mode, async () => {
    const r = await run(qr, mode);
    if (r.status !== 401 || r.body) {
      throw Error(JSON.stringify(r));
    }
  });
}
Deno.test("QR en centavos y comercio de la ruta", async () => {
  const r = await run(qr);
  if (r.status !== 200 || r.body?.importe !== 29 || r.body?.comercio !== shop) {
    throw Error(JSON.stringify(r));
  }
});
Deno.test("Enlace pagado reconoce solo el importe base", async () => {
  const r = await run(link);
  if (
    r.status !== 200 || r.body?.importe !== 1300 ||
    r.body?.solicitud_externa !== link.clientReferenceId
  ) throw Error(JSON.stringify(r));
});
Deno.test("No acredita estados parciales, tarjetas, fracciones o importes inválidos", async () => {
  for (
    const event of [
      { ...link, status: "PROCESSING" },
      { ...link, status: "PARTIAL" },
      { ...link, remainingAmount: 1 },
      {
        ...link,
        transactions: [{ ...link.transactions[0], paymentMethod: "CARD" }],
      },
      { ...qr, amount: 1.001 },
      { ...qr, amount: -1 },
      { ...qr, amount: "1" },
      { ...qr, transactionId: "" },
    ]
  ) {
    if ((await run(event)).body) throw Error("Acreditación indebida");
  }
});
Deno.test("Referencia aún desconocida permite reintento", async () => {
  if ((await run(qr, "unknown")).status !== 503) throw Error();
});

Deno.test("Conserva el contexto de QR firmado para validar destino y entorno",async()=>{
  const id=crypto.randomUUID();
  const meta={solicitud:id,comercio:shop,entorno:"demo",moneda:"MXN"};
  const result=await run({...qr,metadata:{externalMetadata:meta}});
  const context=result.body?.contexto as Record<string,unknown>;
  if(context.comercio!==shop || context.entorno!=="demo" || context.moneda!=="MXN" ||
    result.body?.solicitud_externa!==id) throw Error();
  const invalid=await run({...qr,currency:"USD",metadata:{externalMetadata:meta}});
  if((invalid.body?.contexto as Record<string,unknown>).moneda==="MXN") throw Error();
});
