# cobrafácil en el hackatón

Abre la app antes de presentar. En **Inicia sesión** elige **Practicar sin dinero**. Si ya estás dentro de un negocio, usa el mismo botón en Cobrar. La simulación usa memoria local. Al salir se pierde la práctica. No escanees los QR simulados.

## Recorrido para el jurado

1. «El cliente no trae efectivo. En una venta real basta con una app bancaria compatible con CoDi. Hoy simularemos el pago». Teclea 180 y pulsa **Cobrar con CoDi**.
2. Abre **Nuevo cobro → Pendientes → Retomar cuenta**. Muestra que el QR de $180 sigue pendiente. Pulsa **Simular pago de prueba** y muestra la confirmación.
3. En **Nuevo cobro** escribe 20. Pulsa **Dividir cuenta**. Muestra el reparto equitativo y cambia a **Porcentaje**. Escribe 75 y 25 y crea la cuenta.
4. Cobra la primera parte y simula su pago. Vuelve a la cuenta. Se recibieron $15 y faltan $5. Solo la segunda persona tiene habilitado el cobro.
5. Retoma desde **Pendientes**, simula el segundo pago y muestra la cuenta liquidada. En **Movimientos → Con pagos** enseña las ventas de $180 y $20.

Si falla la conexión, presenta estas capturas como simulación grabada en navegador. Guárdalas en el dispositivo antes del evento.

[Acceso](rediseno/login.png) · [Inicio](rediseno/main.png) · [QR ficticio](rediseno/qr.png) · [Confirmación](rediseno/confirmed.png) · [Equitativo](rediseno/equal.png) · [Porcentaje](rediseno/percent.png) · [Parcial](rediseno/partial.png) · [Liquidada](rediseno/paid.png)

## Cuándo usar cada cuenta

- **Práctica** para el jurado. Sin credenciales ni transferencias.
- **Demo de Pey** solo con autorización. El importe elegido se dirige a la cuenta de prueba y no se devuelve. Admite división. Para el jurado usa la simulación.
- **Comercio** con registro propio. Crea tu cuenta, abre el correo de confirmación más reciente, vuelve a la app, inicia sesión y registra nombre, giro y CLABE. Si hace falta, usa **Reenviar confirmación**. La CLABE por sí sola no activa CoDi.

Cuando Pey habilite el negocio, configura en Supabase la entrada de su UUID en **PEY_COMERCIOS** conservando las demás. Comprueba que la CLABE corresponda a la cuenta autorizada. Configura el webhook y su secreto **PEY_WEBHOOK_** seguido del UUID sin guiones según el [README](../README.md). Mantén las claves fuera del cliente. Antes de presentar un cobro como real, verifica con autorización que el webhook firmado confirme el importe correcto una sola vez y que el movimiento aparezca al volver a la app.

Pendientes del equipo para la entrega final del hackatón son las bases oficiales, el formato y los requisitos específicos de Pey.
