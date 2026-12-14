# cobrafácil | Registro de avances

## 2026-12-12 · Fase 0 · main 666ff25

[Diagnóstico, matriz Pey, riesgos y archivos previstos](cobrafacil-diagnostico.md). Plan leído desde el Escritorio. Base con ZIP y docs/PROMPT_MAESTRO.md sin seguimiento, preservados. Únicos cambios de documentación en este registro y el diagnóstico. Sin migraciones, modificaciones funcionales, altas, transferencias, despliegues, APK ni publicación.

| Criterio | Resultado |
|---|---|
| Inventario, contratos y rutas | Aprobado. Se documentó la base existente y la diferencia con el nuevo plan. |
| Acceso externo con dos usuarios | No verificable. Se reportó carga indefinida en Expo Go. Solo una cuenta de prueba disponible, sin dos dispositivos, redes ni capturas. |
| Conexión desde PC | Aprobado. Metro status, manifiesto Android y bundle LAN HTTP 200. Ajustes públicos de Auth HTTP 200. |
| Correo, sesión y negocio en dispositivo | No verificable. Pendientes redirección efectiva, reinicio, caducidad y cambio de negocio. |
| RLS local | Aprobado. PostgreSQL 17 aislado con auth.uid simulado y dos identidades sintéticas. No sustituye dos sesiones reales. |
| Capacidades Pey y bases | Aprobado el contraste documental. No verificables cancelación, idempotencia externa, cuotas específicas ni activación comercial. |
| Recuperación del QR individual | Fallido por inspección. La entrega se persiste solo para partes. |
| Vigencia limitada y exclusividad CoDi nueva | Fallido por inspección. Se omite expiration y siguen habilitados efectivo, enlaces y montos libres. |
| Línea base, historial y plan | Aprobado. Conteos agregados de solo lectura y orden propuesto en el diagnóstico. |
| Prueba física y entrega pública | No verificable. No se generó instalable ni se publicó la aplicación. |

### Ejecuciones

- Node 22.14, node_modules/typescript/bin/tsc --noEmit, aprobado.
- node --experimental-strip-types --test con los seis archivos tests/*.test.mjs, 18 de 18.
- deno test --node-modules-dir=none tests/pey.test.ts tests/webhook.test.ts, 25 de 25 con dobles de prueba.
- psql -X -v ON_ERROR_STOP=1 sobre la base local ya migrada con profile-rls, pey-rls, demo, webhook, division, abonos e historial, siete transacciones con rollback sin errores.
- Expo CLI export --platform all --output-dir .verify/diag0 --max-workers 2 en modo offline. Primer intento bloqueado por permisos de Hermes. Reejecución autorizada aprobada para iOS y Android. Sin script de lint definido.
- GET de estado y manifiesto Metro, descarga Android, consulta de configuración pública de Auth, lectura del OpenAPI y SELECT agregado con supabase db query --linked. Sin uso de credenciales de terceros.

Fase 1 en espera de autorización. Acordar rama de trabajo antes de editar. Sigue pendiente reproducir en el teléfono afectado y provisionar acceso de prueba autorizado.

## 2026-12-12 · Fase 1 · Implementación local, aceptación externa pendiente

Autorizada la fase 1 y el túnel temporal. Rama fase-1-acceso desde 666ff25. Sin cambios en base de datos, funciones desplegadas, ajustes remotos de Auth, cuentas, cobros o producción.

- App.tsx, src/services/access.ts y supabase.ts distinguen práctica y configuración inválida, limitan esperas de acceso y ofrecen recuperación de sesión. .env.example documenta el retorno opcional de correo.
- Account.tsx incorpora reenvío de confirmación, recuperación de carga, alta inicial de negocio, consulta tras guardado incierto y selección explícita de demo. QuickCharge y PaymentRequest explican la falta de configuración. La validación de activación por el proveedor sigue en el servidor durante la solicitud.
- paymentAlerts.ts separa suscripción y avisos por usuario y negocio. Lee el registro previo para conservar avisos ya vistos. El cambio de pantalla desmonta el contexto del negocio.
- README.md, package.json, package-lock.json y deno.lock registran el acceso externo de desarrollo con @expo/ngrok. El instalador avisó de uuid 3.4.0 obsoleto en dependencias de desarrollo. No se generó APK ni se habilitó distribución permanente.

| Criterio | Evidencia y resultado |
|---|---|
| Acceso por HTTPS externo | Aprobado desde la PC por el túnel. Manifiesto Android y bundle devolvieron HTTP 200. Verificado contenido actualizado tras reiniciar Metro con recarga. El primer reinicio falló por CI vacío y se corrigió a false. |
| Sesión | Aprobado en tests/access.test.mjs con cliente Supabase y transporte simulado para A y B, registro sin sesión, login, reinicio, renovación y logout. El adaptador en memoria no prueba SecureStore físico. |
| Aislamiento | Aprobado localmente con PostgreSQL 17, dos identidades sintéticas y auth.uid simulado. Siete archivos SQL ejecutados con psql y rollback. Sin cambios a RLS. |
| Validación general | Aprobado. tsc --noEmit, Node --experimental-strip-types --test sobre siete archivos (22), deno test --node-modules-dir=none para Pey y webhook (25), expo export --platform all --output-dir .verify/fase1 --max-workers 2. |
| Confirmación por correo y configuración comercial | No verificable de extremo a extremo. Revisar Site URL y Redirect URLs en Auth con el equipo, confirmar el correo en teléfono y verificar alta individual del comercio con Pey. |
| Dos usuarios y redes físicas | No verificable. Falta prueba autorizada con dos dispositivos reales, reinicio, cambio de negocio sin datos residuales y capturas sin información sensible. No se da por resuelto el incidente original. |

No iniciar fase 2 sin autorización. El túnel es temporal y no sustituye la distribución final.

## 2026-12-12 · Fase 2 · Revisión visual pendiente

El usuario confirmó que pudo entrar por el acceso de prueba y autorizó fase 2. Siguen pendientes dos cuentas independientes y comprobación física de aislamiento. Se mantuvo la rama local fase-1-acceso sin descartar sus cambios.

Se actualizaron App.tsx, app.json, src/theme/colors.ts, componentes Controls, PaymentConfirmation y PaymentRequest, pantallas Account, QuickCharge, SalesHistory y SplitBill, src/services/history.ts, README, pruebas de diseño y archivos de dependencias. Se añadieron react-native-safe-area-context y react-native-svg en versiones compatibles con Expo 54. No hubo cambios de esquema, despliegues ni transferencias.

| Criterio | Resultado |
|---|---|
| Acceso, selección, perfil y cobro | Aprobado en [referencias visuales](fase-2/README.md). Se revisaron capturas antes y después. Pendiente aprobación del equipo en dispositivo. |
| 360 × 800 | Aprobado en navegador con 64 unidades reservadas. La acción secundaria quedó visible a partir de y=648.5. |
| 320 × 568 y texto ampliado | Fallo inicial de superposición corregido. Aprobado con desplazamiento en navegador. |
| Borrador y navegación | Aprobado en prueba de interfaz con $180 y concepto ficticio, ida y vuelta desde división y entrada y salida de práctica. Pendientes y Movimientos reutilizan el historial remoto. Validación física de consultas pendiente. |
| Cobro de un toque | Aprobado solo en la vista simulada. No se emiten solicitudes nuevas desde la acción normal. Se conserva la confirmación explícita de la demo de Pey. Integración real pendiente de fase 3. |
| División | Se hereda el total en práctica y se retira la edición libre por persona. Porcentaje corresponde a fase 4. Los contratos históricos siguen pendientes de auditoría. |
| Accesibilidad nativa | No verificable en esta ejecución. Pendientes TalkBack, VoiceOver, teclado físico y del sistema, texto grande real y barras del sistema. |
| Validación | Aprobado tsc --noEmit, Node con --experimental-strip-types --test (24), deno test --node-modules-dir=none (25), expo export --platform all --output-dir .verify/fase2 --max-workers 2 y git diff --check. Manifiesto y bundle Android actualizados por HTTPS, ambos HTTP 200. |

Esperar revisión y autorización de fase 3.

## 2026-12-12 · Fase 3 · Implementación local autorizada

Se conservó la rama fase-1-acceso con los cambios anteriores. Se modificaron QuickCharge, PaymentRequest, SalesHistory y SplitBill. Se retiró PartCollection y se añadieron services/individual, useIndividual y qrcode-generator para práctica. Se actualizaron las funciones crear-cobro y pey-webhook y se preparó 009_codi_individual.sql. [Evidencia y limitaciones](fase-3/README.md).

| Criterio | Resultado |
|---|---|
| $180, nuevo cobro y misma referencia | Aprobado con React Native Web y datos locales. El QR desapareció al simular la recepción. |
| Doble envío | Aprobado con Deno y dos conexiones simultáneas a PostgreSQL local. Un UUID produjo una sola cuenta. Se corrigió un error del simulador que sobrescribía el importe en un duplicado y se repitió la suite. |
| Pérdida de respuesta, rechazo, expiración y actividad | Aprobado con transporte simulado y pruebas de estado. Sin reemisión automática. |
| Firma, aislamiento y duplicados | Aprobado en Deno y PostgreSQL local. Siete pruebas anteriores con 008, después codi-individual, profile-rls e historial con 009. Incluye dos ventas de igual importe, pago tardío, segundo pago y entorno incorrecto. |
| Compilación | Aprobados tsc --noEmit, 27 pruebas Node y 27 Deno, Expo export Android e iOS. Túnel temporal reiniciado tras fallo de Metro durante npm install. |
| CoDi real y teléfonos | No verificable. No hubo despliegue remoto, pago ni publicación. Pendientes el destino configurado, recepción real de metadata, lectura en segundo teléfono y avisos en sesión física. |

La fase 4 queda pendiente de autorización.

### Despliegue autorizado de fase 3

Se aplicó exclusivamente 009 y se desplegaron pey-webhook y crear-cobro en Supabase. Verificación aprobada con tests/codi-individual.sql y rollback. El contrato antiguo fue rechazado con HTTP 400 y un webhook sin firma con HTTP 401. Se conservaron seis cuentas de venta y un pago, sin solicitudes v3 nuevas. No se realizó ninguna transferencia. Pendiente probar el QR de Pey desde el teléfono.

## 2026-12-12 · Fase 4 · División de cuentas

Autorizada la implementación sin cuentas reales. Se mantuvo la rama local fase-1-acceso. [Capturas y procedimiento](fase-4/README.md). Se actualizaron QuickCharge, SplitBill, SalesHistory, PaymentRequest, servicios split, individual y useIndividual, crear-cobro y pruebas. Se agregaron SplitDraft, 010_division_codi.sql y tests/division-codi.sql.

| Criterio | Resultado |
|---|---|
| Equitativo y Porcentaje | Aprobados los ejemplos del plan en TypeScript y PostgreSQL local. Se bloquean porcentajes inválidos y partes sin valor. |
| $20 al 75/25 | Aprobado en ambos órdenes, recuperación del mismo QR simulado, saldo intermedio de $5 o $15, bloqueo de recobro y liquidación. |
| Interfaz | Aprobada en navegador con datos ficticios, alternancia, 100 personas, desplazamiento, aumento tras edición y restablecimiento. Queda pendiente teclado y diálogo de reducción en Android físico. |
| Validación | Aprobados tsc --noEmit, 29 pruebas Node y 29 Deno, exportación Expo Android e iOS y PostgreSQL local con 001–010, pruebas de división, cobro individual, historial y aislamiento. |
| Integración bancaria | No verificable con las cuentas disponibles. No se desplegó 010 ni se usaron fondos o cuentas reales. |

Esperar autorización para la fase 5.

Por indicación del usuario, la división se limita ahora a 2–15 personas. Esta decisión sustituye el máximo anterior. Se adaptaron la app, las pruebas y la migración 010 aún sin desplegar.

## 2026-12-12 · Fase 5 · Implementación local

Antes de comenzar se verificó origin/main en 1a5db45 con el límite de 15 participantes. Cambios de fase 5 en QuickCharge, SalesHistory, PracticeHistory, history.ts, README, migración 011 y pruebas de historial, seguimiento e individual. [Capturas y procedimiento](fase-5/README.md).

| Criterio | Resultado |
|---|---|
| Retomar cuenta y separar movimientos | Aprobado en React Native Web con simulación. Dos órdenes de pago, 15 personas, QR vigente y cierres con y sin pagos. |
| Recuperación y aislamiento | Aprobado con sesiones distintas de PostgreSQL local e identidades sintéticas. La segunda sesión del dueño recuperó el mismo QR ficticio. Se denegó el acceso al otro usuario. |
| Cierre y conciliación | Aprobado en PostgreSQL local con 001–011. Cierre ajeno, saldo cambiado y solicitud vigente rechazados. Un pago tardío exacto modificó el saldo una vez y dejó la venta en revisión. |
| Validación | Aprobados TypeScript, 30 pruebas Node y 29 Deno, exportación Expo de Android e iOS y descarga del bundle de prueba por HTTPS. |
| Dispositivos y banco | No verificable en esta fase. Sin cuentas reales, transferencias ni despliegue de 010 o 011. Falta probar el retorno a primer plano en dos dispositivos con la integración conectada. |

Pendiente autorización para fase 6.

## Fase 6 — Validación mínima local

Pasaron TypeScript, 30 pruebas de Node, 29 de Deno y las pruebas SQL de aislamiento entre comercios y pagos en PostgreSQL 17. Dos solicitudes simultáneas crearon una sola cuenta. Sin despliegue de 010 y 011 ni pagos reales.

## Fase 7 — Pruebas locales y revisión de interfaz

- En Edge con React Native Web y datos simulados retomamos $180 y confirmamos el pago. En $20 al 75/25 probamos ambos órdenes, saldo restante y bloqueo de la parte pagada. Probamos 15 personas a 320 × 568. PaymentRequest.tsx ahora limita la advertencia sobre el QR simulado al tiempo que se muestra.
- [Inicio](fase-7/main.png) · [Equitativo](fase-7/equal.png) · [Porcentaje](fase-7/percent.png) · [Parcial](fase-7/partial.png) · [QR ficticio](fase-7/qr.png) · [Confirmación](fase-7/confirmed.png)
- Pasaron tsc --noEmit, node --experimental-strip-types --test (30), deno test --node-modules-dir=none (29), expo export --platform all y las pruebas de psql en PostgreSQL 17. Dos solicitudes simultáneas dejaron una cuenta. Sin script de lint.
- tests/migracion-mixta.sql verificó en una base desechable que 009 a 011 conservaron dos pagos ($100 CoDi y $50 efectivo), estado, total y referencias. Sin migraciones nuevas ni despliegues.
- Pendientes para aceptación completa del equipo: 010 y 011 remotas, Pey y red real, dispositivos físicos, accesibilidad nativa y prueba con personas externas. No se hicieron transferencias.

## Fase 8 — Demo y ajustes previos

Supabase aplicó 010 y 011 con autorización. La segunda simulación de despliegue no encontró cambios pendientes. La función crear-cobro publicada coincidió con la versión local que admite partes. Sin sesión devolvió 401. No se hicieron pagos ni se cambiaron secretos.

Se ajustó la recuperación del comprobante, el aviso de configuración y la entrada a práctica sin registro. Pasaron TypeScript, 59 pruebas y la exportación para Android e iOS. En Edge se ensayó el [guion](DEMO.md) de principio a fin, incluidos [ambos movimientos](fase-7/demo-history.png) y el aviso bancario sin generar solicitud. Pendientes de verificación externa quedan el alta comercial, los dispositivos y las bases del evento.

## Rediseño y preparación de la fase 9

[Informe visual y pruebas](rediseno/README.md). Pasaron 32 pruebas Node, 29 de Deno, TypeScript y la exportación de Android e iOS. Se fijó expo-asset para SDK 54. EAS recibió solo la configuración pública de Supabase en preview. Se verificó el archivo de envío con build:inspect. Identificador inicial mx.cobrafacil.app.

## Fase 9 · APK 0.2.0

[Instalación, firma, huella y limitaciones](ANDROID.md). Se verificaron la compilación y la firma. En práctica se ensayaron $600 entre tres con dos pagos, conservación del borrador y eventos simultáneos con servicios nativos simulados. Falta validación en dos teléfonos.

## 0.2.1 · Acceso, importes y movimientos

Se sustituyó localhost por confirmar-correo en Supabase Auth. Retorno verificado por HTTPS, pendiente alta con correo de un usuario. Migración 012 y crear-cobro publicados. El importe normal también está disponible para el destino de Pey, incluidas partes fijas. Los pagos permanecen separados del negocio. Sin transferencias. Movimientos agrupa fechas y corte y permite desplegar filtros.

## 0.2.2 · Observaciones

[Guía y capturas](0.2.2/README.md). Migración 013 y funciones desplegadas. [APK verificada](ANDROID.md) con la misma firma de 0.2.1. Pendientes las pruebas físicas.
