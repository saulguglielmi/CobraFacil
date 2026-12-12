# Plan oficial de CobraFácil

Este documento fija el orden de desarrollo para los siguientes turnos.

1. **Paso 1 (Completado)** — Estructura base, tema Morado Vegetta, SQL con RLS y Git.
2. **Paso 2 (Completado)** — Pantalla principal de cobro rápido con teclado numérico grande y botones rápidos `+$20`, `+$50`, `+$100` y `+$200`. Usar la paleta Morado Vegetta (`#7B1FA2`, `#3C096C`, `#E040FB`, `#120024`, `#F3E8FF`).
3. **Paso 3 (Completado)** — Registro e inicio de sesión con Supabase Auth y pantalla de configuración del perfil del comercio (nombre del negocio, giro comercial y cuenta CLABE para Pey) vinculado a `comercios` con RLS.
4. **Paso 4 (Completado)** — Edge Function para la API de Pey y pantalla de generación de QR CoDi y enlace de pago.
5. **Paso 5 (Completado)** — Edge Function receptora del webhook de Pey y suscripción a Supabase Realtime con la alerta «¡Pago Recibido!».
6. **Paso 6 (Completado)** — Lógica e interfaz de división de cuentas equitativa y personalizada.
7. **Paso 7 (Completado)** — Control de pagos parciales y mixtos (CoDi + efectivo) con transición de estados `pendiente` → `pago_parcial` → `liquidada`.
8. **Paso 8 (Implementado, pendiente de revisión en dispositivo)** — Historial de ventas, corte del día y pruebas integrales finales.
