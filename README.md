# CobraFácil

Prototipo móvil de cobros para micronegocios en México. El Paso 1 prepara Expo con TypeScript, los colores y el esquema de Supabase. La pantalla inicial permite probar el cobro rápido en MXN. Ingresa hasta nueve dígitos enteros y dos decimales, añade un concepto opcional y selecciona QR CoDi, enlace o efectivo. Pulsa **Revisar cobro** para editarlo o comenzar uno nuevo. La vista es local y no genera solicitudes, registra pagos ni guarda datos al cerrar la app.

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

En un proyecto Supabase de prueba vacío con Auth y la publicación supabase_realtime, ejecutar una sola vez el contenido de [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) en el editor SQL. Después aplica [002_perfil_comercio.sql](supabase/migrations/002_perfil_comercio.sql) una sola vez. Si ya aplicaste la primera, ejecuta solo la segunda. Expo no ejecuta las migraciones. Para comprobar el aislamiento ejecuta [profile-rls.sql](tests/profile-rls.sql) como administrador en la base de pruebas. El script revierte sus datos al finalizar.

Los importes están en centavos de MXN. Cada cuenta identifica el comercio y si es demo. Las partes y solicitudes pertenecen a una cuenta. Los pagos digitales referencian una solicitud y una transacción única. El efectivo se registra por separado. RLS limita la lectura al propietario. El usuario autenticado puede crear y editar el nombre, giro y CLABE de su propio negocio. Las escrituras de cuentas, partes, solicitudes y pagos siguen reservadas al servidor.

Realtime publica cuentas, solicitudes y pagos. Generar un QR no acredita fondos. La verificación del webhook de Pey, la suscripción móvil y la conciliación de importes son trabajo posterior. La migración por sí sola no valida firmas ni calcula saldos.

## Referencias del equipo

- [Contexto comercial](docs/CobraFacil.md)
- [Stack tecnológico](docs/stack-tecnologico.md)
- [Paleta Morado Vegetta](src/theme/colors.ts)
