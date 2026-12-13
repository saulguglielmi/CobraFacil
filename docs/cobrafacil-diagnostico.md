# cobrafácil | Fase 0 · 12 de diciembre de 2026

Base main 666ff25. Fuente de alcance leída completa en el Escritorio, cobrafacil-plan-maestro-codex.md. Sustituye los flujos anteriores de efectivo, mixtos, división libre y guion. El README y PLAN_PASOS describen la implementación anterior. Solo diagnóstico y documentación.

## Por qué se queda cargando

Reporte del equipo «en Expo Go la abrimos y se queda cargando». Solo hay una cuenta de prueba disponible. No se reprodujo el bloqueo desde el teléfono afectado. No hay evidencia que lo atribuya a Pey, al registro o a RLS.

**Comprobado en la PC.** Metro respondió en localhost y por LAN. El manifiesto Android anunció SDK 54 y un bundle servido en 192.168.100.17:8081. Se descargaron 6 014 513 bytes con HTTP 200 desde la PC. Esa dirección es privada y requiere una ruta hacia esa LAN. Un teléfono usando datos móviles ordinarios no llega directamente. No hay túnel en ese manifiesto. El backend configurado es Supabase remoto por HTTPS. No se localizaron IP locales fijas en el cliente. El QR de Expo carga la aplicación desde Metro y es distinto del QR bancario.

| Punto de fallo | Evidencia y siguiente comprobación |
|---|---|
| Instalación o apertura | El reporte presupone Expo Go instalado. Sin eas.json ni proyecto Android nativo versionado. Si aún aparece Expo Go, probar desde el teléfono en el mismo Wi-Fi http://192.168.100.17:8081/status mientras la dirección esté vigente. Debe responder packager-status:running. Si falla, comprobar red invitada, aislamiento Wi-Fi, VPN, firewall y dirección anunciada. Si responde, comprobar descarga del bundle, compatibilidad SDK, logs de Metro y primer error JS. El status por sí solo no acredita ejecución. |
| «Recuperando sesión…» | App.tsx espera onAuthStateChange para salir del estado inicial. Sin plazo ni recuperación visible. Investigar lectura SecureStore, sesión caducada y primer evento con instalación limpia y sesión previa. |
| Registro e inicio | La consulta pública de ajustes de Auth devolvió HTTP 200, correo y registro habilitados, confirmación automática desactivada. Account.tsx usa signUp sin emailRedirectTo y signInWithPassword. detectSessionInUrl está desactivado. No hay esquema móvil en app.json. El usuario debe confirmar y volver a entrar. Verificar Site URL, redirecciones permitidas y destino del correo en el panel. No se comprobó si apuntan a localhost. Los mensajes genéricos no distinguen varias causas. |
| «Cargando perfil…» | Account.tsx espera la consulta de comercios sin temporizador de interfaz. Si rechaza ofrece reintentar. Cero filas abre el formulario, una entra directamente incluso si es demo y varias ofrecen selección. Al crear el primer perfil, map sobre la lista vacía no añade el registro aunque current sí se actualiza. |
| Negocio ausente | El filtro propietario_id y las políticas RLS restringen por dueño. No hay membresía compartida ni asignación automática de la demo al registrarse. Una cuenta distinta no hereda el comercio de prueba. Mantener el aislamiento. |
| Sin login ni historial | Si falta cualquiera de las dos variables públicas, App.tsx entra directamente a QuickCharge local. El ZIP no incorpora .env. Distinguirlo de una carga bloqueada. |
| QR rechazado | crear-cobro valida JWT, propietario, CLABE y configuración por negocio. Una CLABE guardada no activa CoDi. Hoy el usuario descubre algunos bloqueos al enviar y aparece lenguaje técnico sobre la clave. No inferir inactividad a partir de una caída de red. |
| Sin confirmación | Revisar referencia, firma, recepción del webhook, persistencia, visibilidad RLS y finalmente Realtime. Se recuperan hasta 32 pagos de 24 horas al volver y cada minuto en primer plano. El canal y la bandeja son por usuario, con riesgo de mostrar avisos de otro negocio del mismo dueño. No hay notificación del sistema con la app cerrada. |

Para aislar el incidente registrar modelo, SO, versión de Expo Go, red, texto exacto, tiempo hasta bloqueo y respuesta del endpoint desde el teléfono. Repetir con dos cuentas y dos dispositivos autorizados en redes distintas, usando un canal accesible en la segunda red. No compartir credenciales personales. No se autorizaron altas ni se dispuso de los dispositivos. No hay capturas nuevas.

## Infraestructura aprovechable

Expo administrado 54.0.38, React Native 0.81.5, React 19.1.0, TypeScript 5.9.3, supabase-js 2.120.0, npm con package-lock, Node 22.14 y Deno 2. En copia nueva usar npm ci, npm run typecheck y npm start. El cliente toma EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. No copiar secretos al cliente.

index.ts → App.tsx → Login o Account → BusinessScreens → QuickCharge → SplitBill o SalesHistory. Navegación por estado. PaymentRequest genera y presenta, PartCollection gestiona partes y PaymentConfirmation avisa. Reutilizar amount, profile, split, balance, history, paymentInbox, paymentAlerts, SecureStore y refresco de sesión según AppState. La pantalla actual combina atajos, selector de métodos y revisión. La posición real del botón en diferentes tamaños sigue sin medirse.

PostgreSQL 001–008 conserva comercios, cuentas, partes con posición, solicitudes, pagos y eventos_pey. Reutilizar RLS, reservas, bloqueo de saldos, confirmar_pey e historial_comercial. Auditar cada RPC elevada y sus permisos. supabase/config.toml delega validación de crear-cobro al handler, pey-webhook verifica firma y retorno-pey es informativa. El cliente autenticado aún puede invocar registrar_efectivo y dividir_cuenta con importes libres. La restricción futura debe incluir permisos y servidor, incluso para clientes antiguos.

## Matriz de capacidades de Pey

Contraste con [OpenAPI de Pey](https://docs.pey.mx/openapi.json), [alta y cuenta de prueba](https://docs.pey.mx/docs/tutorials/getting-started/create-an-api-key/) y [webhook QR](https://docs.pey.mx/docs/webhooks/codi/qr/). Evidencia documental y de código. No hubo solicitudes de pago en fase 0.

| Capacidad | Contrato y estado del proyecto |
|---|---|
| QR | POST /codi/qr recibe MXN, concepto de hasta 40 caracteres y generateImage. Hoy usa imagen PNG base64 e id. El contrato permite cero para monto abierto. Mantener monto fijo positivo. El tope interno de 99 999 999 999 centavos no demuestra el máximo de Pey. Límites operativos y cuota de esta cuenta sin verificar. |
| Vigencia y repetición | expiration omitido equivale a 0, sin vencimiento. Si se fija, mínimo 360 segundos. Puede pagarse varias veces. Hoy se omite y no se gestiona expira_en. Riesgo crítico de segundo pago real aunque se oculte el QR. |
| Recuperación | GET /transaction/codi/qr/{id} y GET /transaction/{id} están documentados. Falta integrarlos. Consultar transacciones no acredita cancelación ni recupera necesariamente la imagen. El handler guarda entrega solo para partes. El QR individual y el UUID en useRef pueden perderse al salir. |
| Cancelación e idempotencia | No se encontró cancelación de QR ni garantía de idempotencia del POST en el contrato revisado. UUID, metadata y reserva local no bastan ante respuesta perdida. Si falta referencia, conservar en revisión hasta conciliar. Nunca reemitir por simple timeout. |
| Avisos | Firma Standard Webhooks por comercio, codi.qr.payment_received, referencia, transacción e importe. También procesa enlaces pagados. Reutilizar deduplicación, incidencias y actualización atómica. Auditar evidencia de destino, moneda y entorno, pagos tardíos y dos transacciones distintas para el mismo QR. |
| Enlace | Hoy POST /payment-link/create genera otra operación. No se demostró que entregue el mismo QR exclusivamente CoDi. Bloquear para altas nuevas en fase 3 y mantener conciliación histórica. Igual criterio para QR permanente. |
| Configuración y demo | PEY_COMERCIOS, PEY_DEMO_ y PEY_WEBHOOK_ viven en servidor. El proveedor describe una cuenta de prueba en producción y pagos no devueltos. El límite exacto de un centavo y la prohibición de partes son del proyecto. Verificar destino vigente antes de operar. Simular la división fuera del cobro real. |

## Historial y despliegue compatible

Lectura agregada del proyecto vinculado. Hay cuatro cuentas de venta fuera de demo, una con varias partes, ninguna con efectivo, mezcla ni solicitud pendiente o en revisión. En demo hay dos cuentas, una con solicitud pendiente o en revisión, sin efectivo ni mezcla. No confundir cuentas de venta con usuarios. El esquema no conserva el modo original, así que no se puede cuantificar con certeza la división personalizada. No inferir porcentajes ni cambiar referencias.

Antes de migrar repetir conteos, importes y referencias en entorno controlado. Probar con copias ficticias de historial mixto y solicitudes tardías. Extender esquema con migraciones nuevas compatibles, desplegar primero lectura y conciliación compatibles, después escrituras protegidas y bloqueo de rutas antiguas junto al cambio de cliente. Mantener pendientes antiguos y admitir solo saldo inequívoco. Ante regresión detener nuevas emisiones y volver a lectura compatible sin borrar pagos, deshacer evidencia ni reabrir escrituras inseguras.

## Archivos y criterios previstos por fase

| Fase | Superficie probable | Prueba de salida |
|---|---|---|
| 1 | App.tsx, app.json, src/services/supabase.ts, paymentAlerts.ts, src/screens/Account.tsx, .env.example, README, tests/profile-rls.sql | Dos usuarios, redes y dispositivos, sesión, correo, negocio correcto y denegación cruzada. Separar arranque y bloqueo de activación. |
| 2 | src/theme/colors.ts, src/components, Account, QuickCharge, app.json | Marca, una acción, teclado, accesibilidad, 360 × 800 y 320 × 568 con texto ampliado. |
| 3 | PaymentRequest, QuickCharge, supabase/functions/crear-cobro y pey-webhook, nuevas migraciones, tests/pey.test.ts y webhook.test.ts | $180, bloqueo de doble envío, pérdida de respuesta, vigencia, recuperación y rechazo de otros métodos. |
| 4 | SplitBill, PartCollection, services/split.ts, RPC de división versionada, tests/split.test.mjs y division.sql | Equitativo y Porcentaje en enteros, $20 al 75/25, redondeo, límites, concurrencia y orden inverso. |
| 5 | SalesHistory, services/history.ts, balance.ts, paymentAlerts.ts, RPC de lectura y cierre, tests/historial.sql | Recuperación en otra sesión y cierre con conciliación tardía. |
| 6 | supabase/migrations nuevas, config.toml, funciones, tests SQL y Deno | Auditar RLS, RPC antiguas, integridad, duplicados, concurrencia y preservación de historial. Controles desde cada fase. |
| 7 | tests, pantallas afectadas, docs | Regresión, capturas sin datos privados y pruebas con 2–3 personas. |
| 8 | README, docs, simulación y aviso demo | Ensayar con acceso para jueces, evidencia real autorizada y respaldo identificado. |
| 9 | app.json, perfil de compilación por definir y guía | APK firmado independiente y dos Android físicos. Sin despliegue ni publicación automática. |

## Riesgo de entrega

Las [reglas oficiales, apartados 6, 8 y 10](https://hackatonmexico.com/reglas) fijan cierre el 15 de diciembre de 2026 a las 23:59 de Ciudad de México. Exigen integración productiva demostrable con generación y reacción, enlace funcional sin invitación con acceso de prueba si procede, video de hasta tres minutos, descripción de hasta 500 palabras, instrucciones de hasta 1000, declaración de componentes y equipo final. Repositorio opcional. Verificar postulación en el portal.

Una simulación sola y un APK exclusivamente privado no cubren esos requisitos. La demo oficial de Pey opera en producción, pero la aceptación específica del montaje por el jurado no se ha confirmado. Decidir canal de acceso público controlado y demostración productiva autorizada antes de ejecutar las fases afectadas. No exponer claves, credenciales personales ni datos reales. Priorizar acceso y evidencia funcional ante el plazo.
