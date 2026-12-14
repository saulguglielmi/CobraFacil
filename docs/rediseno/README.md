# cobrafácil · Rediseño 0.2.0

## Qué cambió

La alerta modal interrumpía otra venta, el QR carecía de cuenta regresiva y los movimientos en práctica no tenían resumen. Incorporamos teclado con respuesta táctil, hoja de concepto, pestañas con contador, estado de conexión, progreso por personas e importe y avisos compactos con detalle. El color morado identifica acciones, ámbar indica espera y verde confirma con una marca y texto. La práctica siempre se identifica como simulación.

El QR bancario sigue siendo el PNG de Pey. Se puede ampliar tocándolo. El temporizador usa la vigencia del servidor. La práctica genera únicamente códigos ficticios. Se mantiene el límite autorizado de 2 a 15 participantes, aunque el documento visual menciona 100. Los contratos de pago se conservan.

## Comprobación visual

Capturas de React Native Web en Edge con comercios ficticios, módulos nativos simulados y sin transferencias. Las preferencias del navegador son ilustrativas. En el teléfono, la voz y el aumento de brillo empiezan apagados.

[Acceso](login.png) · [Negocio](profile.png) · [Preferencias](prefs.png) · [QR](qr.png) · [Confirmación](confirmed.png) · [División](equal.png) · [Porcentajes](percent.png) · [Saldo](partial.png) · [Liquidada](paid.png) · [Pendientes](pending.png) · [Movimientos](demo-history.png)

[320](width320.png) · [360](width360.png) · [375](width375.png) · [390](width390.png) · [412](width412.png) · [430](width430.png). A 320 × 568 hay desplazamiento. A 360 × 800 se ven las dos acciones y la navegación en práctica.

## Audio y privacidad

En la práctica toca el indicador de simulación para ajustar preferencias. Con sesión entra en Mi negocio. Los sonidos son originales y locales. Las lecturas usan es-MX. La cola separa avisos, ignora pagos antiguos y guarda los últimos 32 identificadores sonoros en SecureStore. El canal comercial solo acepta pagos CoDi validados, sin incidencia, para el negocio activo. El APK consulta el modo de timbre y No molestar con un módulo propio que Expo Go no incluye. Sin permisos de micrófono ni brillo global.

La app recibe avisos en primer plano y vuelve a consultar al recuperar actividad. No hay notificaciones remotas con la app cerrada. Requerirían registro de dispositivos y envío desde el servidor. La captura se conserva en memoria durante cambios de pestaña, no tras matar el proceso. Los cobros guardados se recuperan en Pendientes.

## Ensayo

Se probó con Playwright el recorrido simulado de $180, reapertura, concepto, división 75/25 en ambos órdenes, pendientes, movimientos, cierres y 15 personas. Se probaron por separado formato de voz y deduplicación. No se midieron tiempos con usuarios externos. Faltan pruebas de TalkBack, texto ampliado, voz, silencio, vibración, brillo y dos Android físicos. Para el jurado sigue el [guion](../DEMO.md).
