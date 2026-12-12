# CobraFácil

Prototipo móvil de cobros para micronegocios en México. El Paso 1 prepara Expo con TypeScript, los colores y el esquema de Supabase. La pantalla inicial permite probar el cobro rápido en MXN. Ingresa hasta nueve dígitos enteros y dos decimales, añade un concepto opcional y selecciona QR CoDi, enlace o efectivo. Pulsa **Revisar cobro** para editarlo o comenzar uno nuevo. La vista es local y no genera solicitudes, registra pagos ni guarda datos al cerrar la app.

## Instalación

Usa Node.js 22.14 y npm en la carpeta del proyecto. En PowerShell ejecuta lo siguiente en un entorno con acceso a npm.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd install
npm.cmd run typecheck
node --experimental-strip-types --test tests/amount.test.mjs
npx.cmd expo install --check
npm.cmd start
```

Abre el proyecto en un cliente compatible con Expo SDK 54. Para Android puedes usar un emulador y pulsar `a` en Metro. El simulador iOS requiere macOS.

La base visual funciona sin credenciales. Las variables públicas de Supabase se dejan vacías. Nunca incluyas secretos de Pey ni claves de servicio en la app, el repositorio o variables EXPO_PUBLIC_.

## Base de datos

En un proyecto Supabase de prueba vacío con Auth y la publicación supabase_realtime, ejecutar una sola vez el contenido de [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) en el editor SQL. La migración requiere los roles de Supabase. No se aplica automáticamente al iniciar Expo.

Los importes están en centavos de MXN. Cada cuenta identifica el comercio y si es demo. Las partes y solicitudes pertenecen a una cuenta. Los pagos digitales referencian una solicitud y una transacción única. El efectivo se registra por separado. RLS limita la lectura al propietario. Las escrituras están reservadas al servidor.

Realtime publica cuentas, solicitudes y pagos. Generar un QR no acredita fondos. La verificación del webhook de Pey, la suscripción móvil y la conciliación de importes son trabajo posterior. La migración por sí sola no valida firmas ni calcula saldos.

## Referencias del equipo

- [Contexto comercial](docs/CobraFacil.md)
- [Stack tecnológico](docs/stack-tecnologico.md)
- [Paleta Morado Vegetta](src/theme/colors.ts)
