# cobrafácil · Fase 3

Referencias de React Native Web con datos ficticios y QR de texto sin valor bancario.

| Esperando pago | Pendientes | Pago simulado |
|---|---|---|
| ![Práctica](phase3-preview.png) | ![Lista](phase3-pending.png) | ![Resultado](phase3-paid.png) |

## Cobros conectados

- La app comprueba estado_codi antes de emitir. crear-cobro admite crear y consultar con comercio e intento. Crear requiere centavos y concepto. Se rechazan métodos, partes, abonos y estados del cliente. Se valida propietario con Auth y RLS.
- iniciar_codi reserva cuenta y solicitud atómicamente. Solo la primera reserva contacta a Pey. Cada venta tiene su UUID, incluso con importes idénticos. La llamada a Pey ocurre fuera de la transacción SQL.
- POST /codi/qr solicita 600 segundos. El plazo local comienza en la reserva. Se guarda la referencia aunque falte la imagen. Al vencer o recibir confirmación se retira el QR. Al volver a primer plano se consulta el estado. Si se perdió la respuesta sin referencia verificable, revisar con el proveedor antes de repetir.
- Consultar estado busca transacciones por identificador del QR. Cualquier actividad oculta el QR en la consulta mientras se espera la confirmación firmada. Una respuesta vacía después del vencimiento permite marcar la operación expirada. Nunca se cancela ni se reemite automáticamente.
- El webhook firmado y conciliar_codi validan comercio, referencia, contexto MXN, entorno, intento, importe y unicidad de transacción. Los pagos adicionales o tardíos quedan registrados para revisión. El destino depende de la configuración de CLABE y clave en servidor. Verificar en el portal que el destino predeterminado de esa clave corresponde al negocio. La integración no comprueba titularidad bancaria.
- Se conservan registros y conciliación anterior. Las partes se consultan sin emitir nuevos cobros hasta implementar el contrato de división. No se recuperan imágenes que la versión anterior nunca guardó.

Fuentes del contrato de [Pey](https://docs.pey.mx/openapi.json) y del [webhook QR](https://docs.pey.mx/docs/webhooks/codi/qr/).

## Procedimiento de pruebas y despliegue

1. En una base aislada aplicar 001–008 y ejecutar los siete archivos SQL anteriores. Las pruebas históricas de división, abonos, demo, pey-rls y webhook usan permisos que 009 revoca.
2. Aplicar 009 en pruebas y ejecutar tests/codi-individual.sql, tests/profile-rls.sql y tests/historial.sql. Repetir TypeScript, Node, Deno y exportación del README.
3. Solo con autorización, verificar destino y secretos por negocio, guardar conteos y referencias y pausar emisiones. Aplicar 009 y actualizar inmediatamente pey-webhook y crear-cobro antes de habilitar el cliente. El receptor anterior pierde el permiso de confirmar durante el intervalo. Verificar reintentos y conciliar eventos pendientes con el panel antes de reabrir.
4. Probar lectura en un segundo teléfono y recuperación tras volver del banco. Ante fallos detener emisiones, conservar el receptor compatible y revisar pendientes sin borrar registros ni reabrir permisos antiguos.
