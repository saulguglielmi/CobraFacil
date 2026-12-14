# Cobrafácil 0.2.2

## Cómo usar los cambios

- **Cobrar.** Toca un concepto rápido para seleccionarlo y vuelve a tocarlo para quitarlo. Desliza la fila para ver más sugerencias según el giro. El botón **+ Concepto** abre el campo editable en la parte superior. El total máximo de una cuenta es $99,999.00 MXN, incluso si se divide.
- **Dividir.** En Porcentaje, al editar una persona, las demás se reparten el resto. Por ejemplo, con tres personas, escribir 75 deja 12.5 y 12.5. Para fijar varias cantidades diferentes selecciona el reparto manual. El redondeo se calcula con enteros.
- **Pendientes.** Toca una venta para revisar el progreso. Si el cliente cambia a efectivo, cancela el cobro en la app y deja de mostrar el QR. No se registra efectivo ni se deshacen pagos. [Pey indica que el QR se puede pagar varias veces hasta que expire](https://docs.pey.mx/docs/api/create-qr/). Si el cliente guardó el código, revisa el banco para evitar cobrar doble. Un evento posterior a la cancelación pasa a revisión.
- **Movimientos.** Con pagos muestra cuentas con importes cobrados. Cerradas muestra saldos que se dejaron de cobrar y cuentas vencidas. Canceladas reúne cobros sin pago cancelados o abandonados. Un cobro parcialmente pagado que se cierra aparece en Con pagos y Cerradas sin duplicar ingresos. En Buscar y filtrar puedes escribir un concepto, un folio o el total sin signo ni separador de miles, por ejemplo 1250.50.
- **Configuración.** Toca el engrane desde Cobrar, Pendientes o Movimientos. El modo oscuro se guarda en el dispositivo. El QR conserva fondo blanco.
- **Acceso.** Se mantiene el correo y contraseña con confirmación de Supabase Auth. No se requiere cuenta de Google.

## Capturas simuladas

[Inicio](main.png) · [Modo oscuro](night.png) · [Concepto](concept.png) · [Porcentajes](percent.png) · [Detalle](detail-view.png) · [Detalle oscuro](night-view.png) · [Cerradas](closed.png) · [Canceladas](cancelled.png) · [Filtros](filters.png) · [Máximo](limit.png)

## Pruebas

Se ejecutaron 34 pruebas Node, 30 Deno, TypeScript, exportación Expo Android e iOS y PostgreSQL local con migraciones hasta 013. Se comprobó aislamiento entre comercios, cancelación, revisión de pago tardío, saldo modificado, cierre con pago parcial y rechazo de totales superiores al máximo.

Se usó React Native Web en Edge con datos y servicios nativos simulados. Se revisaron seis tamaños, la captura de $180, la división en ambos órdenes y hasta 15 personas, búsqueda por importe y recuperación de una venta. No se enviaron pagos. Falta validar con teclado físico o virtual Android, TalkBack, texto ampliado y usuarios de distintas edades.

Las decisiones se apoyan en las recomendaciones de [Android sobre controles táctiles](https://developer.android.com/guide/topics/ui/accessibility/apps) y del [W3C sobre accesibilidad para personas mayores](https://www.w3.org/WAI/older-users/).
