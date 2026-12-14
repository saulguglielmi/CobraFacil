# Cobrafácil

[APK de prueba 0.2.2 · Instalación y verificación](docs/ANDROID.md)

[Rediseño 0.2.0, capturas y límites de la prueba](docs/rediseno/README.md)

[Uso de cancelaciones, límite de cobro, conceptos y modo oscuro](docs/0.2.2/README.md)

## Demo del hackatón

Desde **Inicia sesión** pulsa **Practicar sin dinero**. El jurado puede probar la aplicación sin registrarse. [Guion, capturas y activación de comercios](docs/DEMO.md).

## Fase 5 · Pendientes y movimientos

En **Practicar sin dinero**, divide $20 entre dos personas, simula un pago y pulsa **Nuevo cobro**. En **Pendientes** retoma la venta o cierra el seguimiento cuando no haya solicitudes activas. Comprueba el ingreso y el saldo restante en **Movimientos → Cerradas**. La práctica se conserva solo mientras se permanece en ese modo.

[Capturas, pruebas y requisitos del servidor](docs/fase-5/README.md)

## Fase 4 · División de cuentas

El límite vigente es de 2 a 15 personas. Usa **Practicar sin dinero** en la demo de Pey. Teclea 20, entra en **Dividir cuenta**, elige **Porcentaje** y escribe 75 y 25. Pulsa **Crear cuenta dividida** y después **Cobrar** en la primera fila. Solo en práctica aparece **Simular pago de prueba**. Regresa a la cuenta y comprueba que falten $5.00. Inicia otro cobro y recupera la mesa desde **Pendientes**. La práctica se guarda en memoria mientras sigas en ese modo. La cuenta de Pey permanece separada.

[Capturas y validaciones](docs/fase-4/README.md)

## Fase 3 · Cobro individual CoDi

Abre la demo de Pey y elige **Practicar sin dinero**. Captura 180, agrega un concepto y pulsa **Cobrar con CoDi**. El QR solo contiene texto de prueba. Pulsa **Nuevo cobro**, abre **Pendientes**, recupera el mismo intento y pulsa **Simular pago de prueba**. Comprueba el importe y la referencia en **Movimientos**. La práctica se descarta al salir.

El cliente comprueba el contrato antes de solicitar dinero. La operación conectada requiere la migración 009 y las dos funciones actualizadas. La demo conectada conserva la confirmación explícita del pago real. Consulta [validaciones y despliegue](docs/fase-3/README.md). Las fases anteriores describen versiones previas.

## Fase 2 · Revisión visual

En Expo Go recarga el proyecto. En la demo de Pey elige **Practicar sin dinero** para probar el teclado. Introduce 180, agrega un concepto y abre **Dividir cuenta**. Al volver se conserva el borrador. **Cobrar con CoDi** en práctica abre una vista simulada. La nueva acción normal también se mantiene en simulación hasta completar la fase 3. En la cuenta de Pey la confirmación explícita sí puede generar una solicitud real. Evita confirmarla durante la revisión visual.

Revisa [las comparativas de interfaz](docs/fase-2/README.md). Las instrucciones de los pasos originales corresponden a la versión anterior y algunas acciones ya cambiaron de lugar.

## Fase 1 · Acceso desde otra red

Con Node 22.14 y una copia limpia ejecuta `npm ci`. Copia .env.example a .env solo si no existe. Para la práctica local deja las variables vacías. Para entrar con correo configura la URL raíz HTTPS de Supabase y la clave publicable del mismo proyecto con prefijo sb_publishable_. Una configuración parcial muestra una advertencia. Reinicia Expo al cambiar variables. Nunca incluyas una clave secreta en variables públicas.

En Auth usa como Site URL la dirección HTTPS del proyecto seguida de /functions/v1/confirmar-correo. Despliega la función pública confirmar-correo antes de configurar esa URL. Si necesitas una página distinta, permite su URL exacta en Redirect URLs y usa EXPO_PUBLIC_EMAIL_REDIRECT_URL con esa misma página, sin parámetros. Debe ser una página de confianza de tu equipo sin rastreadores ni registro de tokens. Si se deja vacía, se usa el destino configurado en Supabase. No uses el túnel temporal como retorno. Para confirmar, abre el correo más reciente y regresa a la app para iniciar sesión. Puedes solicitar otro correo desde el acceso.

Para la misma LAN usa `npm start`. Para pruebas externas autorizadas usa `npm run start:externo` y escanea el QR de Metro desde Expo Go compatible con SDK 54. El túnel de desarrollo depende de la PC encendida, internet y ngrok. Quien conozca la dirección podrá acceder al servidor de desarrollo. Compártela solo con participantes autorizados, ciérrala al terminar con Ctrl+C y nunca la uses como entrega pública. Un teléfono atascado antes de mostrar texto de la app requiere revisar la dirección, conectividad y versión de Expo Go. Si aparece «Recuperando sesión…» o «Cargando perfil…», espera el mensaje y reintenta con conexión.

Cada usuario ve sus negocios por propietario. El primer registro permite crear un perfil sin CLABE. No asigna la demo de otra persona. Cada destino de cobro requiere configuración y validación de Pey por negocio, más un webhook firmado. La CLABE por sí sola no confirma activación. Solo el servidor puede determinar si existe la configuración correspondiente y el proveedor puede rechazarla. No uses una cuenta personal para pruebas compartidas.

Para validar usa dos identidades de prueba autorizadas, una en Wi-Fi y otra con datos. Inicia sesión, comprueba que cada una solo accede a su negocio, reinicia, cambia entre perfiles propios, verifica que se limpien los borradores y avisos, cierra sesión e intercambia los dispositivos. No generes cobros. Registra dónde se detuvo cualquier fallo sin incluir URLs de confirmación, credenciales, CLABE o QR.

## Funcionalidad de la versión anterior

Prototipo móvil de cobros para micronegocios en México. El Paso 1 prepara Expo con TypeScript, los colores y el esquema de Supabase. La pantalla inicial permite probar el cobro rápido en MXN. Ingresa hasta nueve dígitos enteros y dos decimales, añade un concepto opcional y selecciona QR CoDi, enlace o efectivo. Pulsa **Revisar cobro** para editarlo o comenzar uno nuevo. Sin Supabase se abre una demostración local. Con Supabase y Pey configurados, el botón de generación crea una solicitud real. En el comercio real, confirmar efectivo registra el importe en Supabase.

## Instalación

Usa Node.js 22.14 y npm en la carpeta del proyecto. En PowerShell ejecuta lo siguiente en un entorno con acceso a npm.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd install
npm.cmd run typecheck
node --experimental-strip-types --test tests/amount.test.mjs tests/profile.test.mjs
npx.cmd expo install --check
npm.cmd start
```

Abre el proyecto en un cliente compatible con Expo SDK 54. Para Android puedes usar un emulador y pulsar `a` en Metro. El simulador iOS requiere macOS.

La base visual funciona sin credenciales. Las variables públicas de Supabase se dejan vacías. Nunca incluyas secretos de Pey ni claves de servicio en la app, el repositorio o variables EXPO_PUBLIC_.

## Paso 3 · Acceso y perfil del comercio

Sin las dos variables de Supabase, la app abre directamente la demostración de cobro. Para probar el registro y la edición del perfil, completa estos pasos en un proyecto de pruebas.

1. Aplica las migraciones en orden como se indica abajo. Habilita el acceso con correo y contraseña.
2. Configura `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env` con la URL y la clave publicable del mismo proyecto. Reinicia Expo y recarga la app.
3. Crea una cuenta y confirma el correo si el proyecto lo solicita. Vuelve a la app e inicia sesión.
4. Guarda el nombre del negocio y el giro comercial. Puedes dejar pendiente la CLABE. La app comprueba sus 18 dígitos y el dígito verificador. Usa datos ficticios durante las pruebas. Guardarla no valida la titularidad ni activa Pey.
5. Desde **Mi negocio** edita el perfil o cierra sesión. Comprueba que al volver a entrar se conserva el perfil. Si tienes varios negocios, elige uno al iniciar sesión.

## Base de datos

En un proyecto Supabase de prueba vacío con Auth y la publicación supabase_realtime, ejecutar una sola vez el contenido de [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) en el editor SQL. Después aplica [002_perfil_comercio.sql](supabase/migrations/002_perfil_comercio.sql) una sola vez. Si ya aplicaste la primera, ejecuta la segunda sin repetir la primera. Expo no ejecuta las migraciones. Para comprobar el aislamiento ejecuta [profile-rls.sql](tests/profile-rls.sql) como administrador en la base de pruebas. El script revierte sus datos al finalizar.

Los importes están en centavos de MXN. Cada cuenta identifica el comercio y si es demo. Las partes y solicitudes pertenecen a una cuenta. Los pagos digitales referencian una solicitud y una transacción única. El efectivo se registra por separado. RLS limita la lectura al propietario. El usuario autenticado puede crear y editar el nombre, giro y CLABE de su propio negocio. Las escrituras de cuentas, partes, solicitudes y pagos siguen reservadas al servidor.

Realtime publica cuentas, solicitudes y pagos. Generar un QR no acredita fondos. La verificación del webhook de Pey, la suscripción móvil y la conciliación de importes son trabajo posterior. La migración por sí sola no valida firmas ni calcula saldos.

## Referencias del equipo

- [Contexto comercial](docs/CobraFacil.md)
- [Stack tecnológico](docs/stack-tecnologico.md)
- [Paleta Morado Vegetta](src/theme/colors.ts)

## Paso 4 · Solicitudes de cobro

Aplica [003_solicitud_pey.sql](supabase/migrations/003_solicitud_pey.sql) después de 002. En un proyecto vinculado puedes aplicar las migraciones pendientes con `supabase db push` y publicar la función con `supabase functions deploy crear-cobro --use-api`. La función valida el JWT con Auth y consulta el comercio con RLS antes de reservar una cuenta y una solicitud. Cada intento usa un UUID único.

Configura el secreto **PEY_COMERCIOS** en Supabase Edge Functions. Su valor es un objeto JSON indexado por el UUID de cada comercio. Ejemplo con marcadores ficticios:

```json
{
  "UUID_DEL_COMERCIO": {
    "clabe": "CLABE_VERIFICADA_DE_18_DIGITOS",
    "apiKey": "CLAVE_PEY_DE_ESTE_COMERCIO",
    "successUrl": "https://example.org/retorno",
    "backUrl": "https://example.org/cancelacion"
  }
}
```

Usa una clave de Pey habilitada para CoDi cuya cuenta receptora predeterminada corresponda al comercio. Comprueba la titularidad y la CLABE antes de habilitarla. El perfil de la app por sí solo no registra una cuenta bancaria en Pey. Si cambia la CLABE, la función bloquea la generación hasta que se verifique y actualice el secreto. Publica también las páginas públicas con `supabase functions deploy retorno-pey --use-api`. Si omites successUrl y backUrl del JSON se usan las rutas /functions/v1/retorno-pey/regreso y /functions/v1/retorno-pey/cancelacion del proyecto. Ambas son informativas y nunca modifican el estado del pago. Elimina del ejemplo las URL ficticias antes de guardar la configuración. Nunca guardes ese objeto en Git ni en Expo.

Con sesión iniciada, introduce el importe y un concepto de hasta 40 caracteres. Selecciona QR CoDi o Enlace, revisa y confirma. La función envía pesos a [Pey](https://docs.pey.mx/openapi.json) y guarda la referencia. Ante un resultado incierto, revisa Pey antes de repetir la operación. Ni el QR ni el retorno del enlace confirman un pago. La conciliación corresponde al Paso 5.

Ejecuta `deno test tests/pey.test.ts` para probar el contrato sin enviar solicitudes reales y [tests/pey-rls.sql](tests/pey-rls.sql) como administrador en la base de prueba para validar permisos, atomicidad y duplicados.

### Comercio de demostración

Aplica la migración 004 antes de desplegar esta versión. Un administrador puede habilitar un solo comercio de demostración por propietario. El servidor identifica el perfil por `comercios.es_demo`, usa exclusivamente el secreto `PEY_DEMO_` seguido del UUID del comercio sin guiones y marca sus cuentas como demo. Este secreto contiene solo la API key vinculada al destino oficial. No se usa la clave del negocio real como alternativa.

Elige **CobraFácil Demo** al iniciar sesión o desde **Mi negocio → Cambiar de negocio**. Desde la migración 012, el importe se captura con el teclado y también se puede dividir. Usa montos pequeños. [Pey indica que los pagos son reales y no se devuelven](https://docs.pey.mx/docs/tutorials/getting-started/create-an-api-key/). No uses la demo para ventas. Usa `tests/demo.sql` solo con la versión 008 y `tests/importe-pey.sql` tras aplicar 012.

## Paso 5 · Confirmación de pagos

Aplica [005_webhook_pey.sql](supabase/migrations/005_webhook_pey.sql) y ejecuta `supabase functions deploy pey-webhook --use-api`. La función recibe peticiones sin JWT de Supabase y exige la firma de Standard Webhooks sobre el cuerpo original.

1. En [Desarrollador de Pey](https://portal.pey.mx/developers), abre el engrane de la API key del comercio. [Pey admite un solo webhook por clave](https://docs.pey.mx/docs/tutorials/getting-started/set-up-webhooks/). Comprueba si ya existe uno antes de cambiarlo.
2. Usa `https://<proyecto>.supabase.co/functions/v1/pey-webhook/<uuid-del-comercio>` con el UUID completo y los guiones. Registra cada negocio por separado.
3. En los secretos de Supabase Edge Functions guarda el secreto de firma entregado por Pey bajo el nombre `PEY_WEBHOOK_` seguido del UUID de ese comercio en minúsculas sin guiones. No uses la API key como secreto de firma ni lo incluyas en la app.
4. Abre la app con sesión iniciada. El receptor admite [pagos QR CoDi](https://docs.pey.mx/docs/webhooks/codi/qr/) y [enlaces pagados](https://docs.pey.mx/docs/webhooks/payment-link/status-update/) con una transacción CoDi y saldo restante cero. Cada solicitud digital se valida por su importe exacto, aunque solo cubra una parte del total.
5. Realtime comunica las inserciones en pagos. La app consulta el registro con RLS y muestra «¡Pago Recibido!» con el nombre del comercio y el importe. Al abrir la app, volver al primer plano o recuperar la conexión, se revisan hasta los 32 pagos más recientes de las últimas 24 horas. La confirmación permanece hasta que se cierre. SecureStore conserva en el dispositivo los últimos 32 identificadores leídos por usuario. No hay notificaciones del sistema con la app cerrada.

La tabla privada `eventos_pey` permite revisar importes distintos o pagos adicionales sin duplicar créditos. La función devuelve 503 si no hay secreto o todavía no existe la referencia, 401 ante firmas inválidas y 422 para transacciones no admitidas. Un enlace de regreso nunca confirma el pago.

Ejecuta `deno test --node-modules-dir=none tests/pey.test.ts tests/webhook.test.ts` y [tests/webhook.sql](tests/webhook.sql) en la base de pruebas. La prueba SQL se revierte al terminar.

## Paso 6 · Dividir cuenta

Aplica la migración 006 y despliega de nuevo `crear-cobro`. En **Dividir cuenta** indica el total y entre 2 y 15 personas. El reparto equitativo asigna los centavos restantes a las primeras personas. El personalizado exige un importe positivo por persona y una suma exacta.

En **CobraFácil Demo** empieza con $800 y prueba $200, $250 y $350 en **Personalizada**. La división en esta pantalla es una práctica local que se descarta al salir. No genera solicitudes en Pey ni altera los registros de venta.

En el negocio real, **Guardar y cobrar por persona** crea la cuenta y sus partes en una sola transacción. Para emitir una solicitud se elige QR CoDi o enlace y se confirma el importe de esa persona. Se requiere una cuenta receptora activa y el webhook del comercio configurado. Las cuentas pendientes se pueden retomar en **Dividir cuenta**. Si ya se generó una solicitud, vuelve a mostrarla desde la misma parte.

Pruebas de división: `node --experimental-strip-types --test tests/split.test.mjs`, `deno test --node-modules-dir=none tests/pey.test.ts` y `tests/division.sql` en una base de pruebas con las migraciones aplicadas.

## Paso 7 · Abonos y pagos mixtos

Aplica la migración 007. En **Abonos y pagos mixtos** introduce el total, abre una cuenta o retoma una existente. También puedes abonar por persona desde una cuenta dividida. El campo de importe propone todo el saldo disponible y permite indicar una cantidad menor.

- En efectivo, revisa el importe y confirma que recibiste el dinero antes de registrarlo. Un abono registrado no puede eliminarse desde esta pantalla.
- Para cobrar por CoDi, elige QR o enlace. Una solicitud pendiente reserva ese importe pero no se suma al dinero recibido. Solo puede haber una solicitud digital activa por parte. Mientras se confirma, puedes recibir el resto en efectivo.
- La cuenta pasa de pendiente a pago parcial y se liquida al cubrir el total. El servidor comprueba el saldo bajo bloqueo antes de cada registro. Los importes inconsistentes se envían a revisión.

En **CobraFácil Demo → Abonos y pagos mixtos · Simular** practica con $800. Registra $200 en efectivo simulado y $600 con **Simular CoDi**. Esta práctica se descarta al salir y no genera movimientos en Pey ni en Supabase.

Ejecuta `node --experimental-strip-types --test tests/balance.test.mjs` y `tests/abonos.sql` en una base de pruebas con todas las migraciones aplicadas.

## Paso 8 · Historial y corte del día

Aplica [008_historial.sql](supabase/migrations/008_historial.sql) después de las siete migraciones anteriores. En la pantalla principal del negocio selecciona **Historial y corte del día**.

- El corte usa la fecha de registro de cada pago en la zona America/Mexico_City, de medianoche a medianoche. Un abono recibido hoy se cuenta hoy aunque la venta se haya abierto antes. Una cuenta liquidada se cuenta el día del último pago válido.
- **Por cobrar ahora** muestra las cuentas abiertas de todas las fechas y su saldo actual. Las cuentas en revisión aparecen por separado. Los importes con incidencia, cancelaciones sin pago y solicitudes sin confirmar no se suman al corte.
- **Del día** muestra cuentas abiertas ese día o con pagos registrados en esa fecha. **Abiertas** incluye pendientes, parciales y en revisión. **Todas** permite buscar también en fechas anteriores. La lista se pagina de 20 en 20 y se puede filtrar por estado o método. Usa el concepto o una referencia para localizar una operación.
- Pulsa una cuenta para ver sus pagos y solicitudes. El saldo y el estado del detalle son actuales. Las cuentas abiertas con partes permiten retomar los abonos. Un QR individual ya emitido conserva su registro.
- **Compartir corte** abre el selector de Android o iOS con el resumen del día seleccionado. Este corte es informativo y se actualiza con los pagos. No bloquea la jornada ni genera una factura.
- El comercio de demostración muestra exclusivamente su propia actividad de Pey. Las simulaciones locales de división o abonos no se guardan en la base de datos.

### Validación final

Con las dependencias instaladas, usa Node 22.14 y Deno 2 para ejecutar las comprobaciones desde la raíz del proyecto.

```powershell
npm.cmd run typecheck
node --experimental-strip-types --test tests/individual.test.mjs tests/design.test.mjs tests/access.test.mjs tests/amount.test.mjs tests/profile.test.mjs tests/paymentInbox.test.mjs tests/split.test.mjs tests/balance.test.mjs tests/history.test.mjs
deno test --node-modules-dir=none tests/pey.test.ts tests/webhook.test.ts
npx.cmd expo export --platform all --output-dir .verify/bundle
```

En una base de prueba con las ocho migraciones, ejecuta los archivos SQL de `tests/` como administrador. Cada archivo crea sus propios registros dentro de una transacción y termina con `rollback`. Para comprobar el flujo en dispositivo, abre el historial de la demo, filtra CoDi, revisa el detalle del pago confirmado, cambia de fecha y vuelve a **Hoy**. Comprueba que el negocio real no incluya los importes enviados a Pey.
