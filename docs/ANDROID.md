# cobrafácil 0.2.0 · Android

APK de prueba firmado con EAS, compilación 2, paquete mx.cobrafacil.app, Android 7.0 o superior. Código ab5a6db en origin/main. [Compilación de Expo](https://expo.dev/accounts/waltermp1/projects/cobra-facil/builds/4a80fdc7-a47d-428c-9c38-4645dc67f241). Distribución interna. El APK y la clave de firma no se incluyen en Git.

Archivo local cobrafacil-0.2.0.apk en la raíz del proyecto. Tamaño de 67 195 760 bytes. SHA-256

    18845058B46669911138769012DBC8716566A9E2F7C621A903F53634D640F612

## Instalación

1. Pasa el archivo al teléfono por un canal privado de confianza. En Windows verifica la huella con `Get-FileHash .\cobrafacil-0.2.0.apk`.
2. Abre el APK en Android. Si lo pide, permite instalar aplicaciones únicamente desde la fuente de confianza que estás usando. Instala y revoca ese permiso en Ajustes al terminar.
3. Abre cobrafácil y pulsa **Practicar sin dinero**. Sigue el [guion de demostración](DEMO.md). Esta opción funciona con datos de prueba en memoria. El acceso conectado usa el Supabase del proyecto y requiere internet. La cuenta de demostración de Pey mueve dinero real. No autoriza ventas comerciales.

## Compilación y verificación

Con Node 22 y dependencias instaladas desde el lockfile, se ejecutaron `tsc --noEmit`, pruebas de Node y Deno, `expo export --platform all`, `eas build:inspect --platform android --stage archive --profile demo --output .verify/archive9b` y `eas build --profile demo --platform android --no-wait --non-interactive`. El perfil demo usa la configuración pública de Supabase en preview y firma de Android gestionada en EAS. El primer intento falló por falta de versionName en el módulo de sonido. El segundo terminó correctamente.

Se verificaron firma v2 con apksigner, nombre, versión, permisos y arquitecturas con aapt. Incluye bundle Hermes y las dos variables públicas esperadas. No necesita Metro ni Expo Go. El literal sb_secret_ en la biblioteca de Supabase es un prefijo de detección, sin una credencial adjunta.

## Pruebas pendientes

No había dispositivos conectados. Falta instalación limpia en dos teléfonos con redes distintas, arranque independiente, comprobación de usuarios separados, lector de pantalla, texto ampliado, audio, brillo, vibración, recuperación tras reinicio y cambio de red. Faltan alta comercial de Pey, validación bancaria autorizada y bases oficiales del evento. No se efectuaron transferencias. Consulta el [informe de diseño](rediseno/README.md).
