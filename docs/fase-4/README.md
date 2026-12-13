# cobrafácil · División

Capturas de React Native Web con datos ficticios. La práctica no contacta a Pey.

| Equitativo | Porcentaje | Suma inválida |
|---|---|---|
| ![Equitativo](phase4-equal.png) | ![Porcentaje](phase4-percent.png) | ![Exceso](phase4-invalid.png) |

| Pago parcial | Liquidación |
|---|---|
| ![Faltan cinco](phase4-partial.png) | ![Pagado](phase4-paid.png) |

Los importes se expresan en centavos y los porcentajes en centésimas. El reparto equitativo asigna el residuo por posición. El porcentual distribuye los centavos restantes por mayor residuo con desempate por posición. El cliente y PostgreSQL calculan por separado.

Con 009 aplicada en una base aislada, aplica 010 y ejecuta tests/division-codi.sql, tests/codi-individual.sql, tests/historial.sql y tests/profile-rls.sql. Para usar el flujo conectado, previa autorización, aplicar 010 y actualizar crear-cobro junto con el cliente. Se conserva el webhook de fase 3. La nueva acción parte emplea el UUID de la parte para reservar una sola solicitud y comprueba el importe fijo, propietario y saldo en servidor. Las divisiones previas conservan su historial sin inventar porcentajes. La demo bancaria no acepta divisiones.

El flujo con una cuenta comercial habilitada sigue pendiente de verificación. Mientras tanto usa Practicar sin dinero.
