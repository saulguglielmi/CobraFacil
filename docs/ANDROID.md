# Cobrafácil 0.2.2 · Android

APK de prueba firmado con EAS, compilación 4, paquete mx.cobrafacil.app, Android 7.0 o superior. Código 40ae883 en origin/main. [Compilación de Expo](https://expo.dev/accounts/waltermp1/projects/cobra-facil/builds/37caf561-8916-4330-bbb8-bcee86f173c4). Distribución interna. El APK y la clave de firma no se incluyen en Git.

Archivo local cobrafacil-0.2.2.apk en la raíz del proyecto. Tamaño de 67 208 332 bytes. SHA-256

    2B0906C36B98F7FDCDAEF068482CFFCE17CB1114B86ABB7D200571CC252B4B97

La firma coincide con la versión 0.2.1. Instala encima de la anterior. Si usaste un enlace antiguo que abría localhost, intenta iniciar sesión y selecciona **Reenviar confirmación** si se solicita. Usa el correo más reciente.

[Cambios y capturas de la versión](0.2.2/README.md)

## Instalación

1. Pasa el archivo al teléfono por un canal privado de confianza. En Windows verifica la huella con `Get-FileHash .\cobrafacil-0.2.2.apk`.
2. Abre el APK en Android. Si lo pide, permite instalar aplicaciones únicamente desde la fuente de confianza que estás usando. Instala y revoca ese permiso en Ajustes al terminar.
3. Abre cobrafácil y pulsa **Practicar sin dinero**. Sigue el [guion de demostración](DEMO.md). Esta opción funciona con datos de prueba en memoria. El acceso conectado usa el Supabase del proyecto y requiere internet. La cuenta de demostración de Pey mueve dinero real. No autoriza ventas comerciales.

## Compilación y verificación

Con Node 22 y dependencias instaladas desde el lockfile, se ejecutaron `tsc --noEmit`, pruebas de Node y Deno, `expo export --platform all`, `eas build:inspect --platform android --stage archive --profile demo --output .verify/archive9b` y `eas build --profile demo --platform android --no-wait --non-interactive`. El perfil demo usa la configuración pública de Supabase en preview y firma de Android gestionada en EAS. Se mantuvo la clave de firma anterior.

Se verificaron firma v2 con apksigner, nombre, versión, permisos y arquitecturas con aapt. Incluye bundle Hermes y las dos variables públicas esperadas. No necesita Metro ni Expo Go. El literal sb_secret_ en la biblioteca de Supabase es un prefijo de detección, sin una credencial adjunta.

## Pruebas pendientes

No había dispositivos conectados. Falta instalación limpia en dos teléfonos con redes distintas, arranque independiente, comprobación de usuarios separados, lector de pantalla, texto ampliado, audio, brillo, vibración, recuperación tras reinicio y cambio de red. Faltan alta comercial de Pey, validación bancaria autorizada y bases oficiales del evento. No se efectuaron transferencias. Consulta el [informe de diseño](rediseno/README.md).
