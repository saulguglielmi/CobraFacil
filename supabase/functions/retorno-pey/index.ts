Deno.serve((req) => {
  const path = new URL(req.url).pathname.split("/").pop();
  if (path !== "regreso" && path !== "cancelacion") {
    return new Response("Página no encontrada", { status: 404 });
  }
  const back = path === "cancelacion";
  const title = back ? "Saliste del pago" : "Volviste de Pey";
  const lines = back
    ? [
      "Si aún quieres pagar, pide al comercio",
      "que revise el estado del cobro antes",
      "de volver a intentarlo.",
    ]
    : [
      "Pide al comercio que compruebe",
      "el pago antes de cerrar la cuenta.",
      "Esta página no es un comprobante.",
    ];
  return new Response(
    [
      "CobraFácil",
      title,
      "",
      lines.join(" "),
      "",
      "Puedes cerrar esta ventana.",
    ].join("\n"),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    },
  );
});
