# cobrafácil · Seguimiento de ventas

Vistas de práctica en navegador con datos ficticios.

| Pendientes | Confirmación | Movimientos |
|---|---|---|
| ![Pendientes](phase5-pending.png) | ![Cierre](phase5-closing.png) | ![Cerradas](phase5-closed.png) |

Una venta sin pagos puede marcarse abandonada. Una venta parcial conserva el ingreso y el importe sin cobrar. El cierre se bloquea ante una solicitud pendiente o incierta, aunque el teléfono ya haya ocultado el QR. Consulta el estado para reconciliar la expiración. Cerrar el seguimiento no cancela pagos bancarios. Una transacción tardía verificada y de importe exacto se registra una sola vez y requiere revisión.

La práctica no produce comprobantes bancarios. En la versión conectada solo se comparten comprobantes de pagos CoDi válidos con referencia de la venta, transacción y fecha. El historial preserva el método original de pagos antiguos.

En una base de pruebas con 010, aplicar 011_seguimiento.sql y ejecutar tests/seguimiento.sql, tests/division-codi.sql, tests/codi-individual.sql, tests/historial.sql y tests/profile-rls.sql. El proyecto remoto requiere autorización para actualizar primero 010 y crear-cobro y después 011. Las funciones nuevas de seguimiento conectado necesitan esa actualización.
