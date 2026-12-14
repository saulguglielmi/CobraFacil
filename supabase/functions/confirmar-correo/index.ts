const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
};

Deno.serve((request) => {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers });
  }
  const url = new URL(request.url);
  if (!url.pathname.endsWith("/volver")) {
    // Sustituye el fragmento de sesión de Auth sin leerlo ni enviarlo a otro sitio.
    return new Response(null, {
      status: 303,
      headers: { ...headers, Location: "/functions/v1/confirmar-correo/volver#fin" },
    });
  }
  // Supabase también redirige aquí los enlaces vencidos. El acceso verifica el resultado.
  return new Response([
    "cobrafácil · Confirmación de correo",
    "",
    "Vuelve a la app e inicia sesión con tu correo y contraseña.",
    "",
    "Si la app todavía te pide confirmar tu correo, toca «Reenviar confirmación» y abre solo el enlace más reciente.",
    "",
    "Puedes cerrar esta ventana.",
  ].join("\n"), { headers });
});
