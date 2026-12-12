# Decisiones del stack tecnológico

## 1. Criterios de selección

El stack se seleccionó para desarrollar un prototipo funcional en un plazo reducido, con un presupuesto de desarrollo de $0 MXN y una curva de aprendizaje manejable. Se priorizó la reutilización de conocimientos, la reducción de infraestructura propia, la integración entre tecnologías y la posibilidad de evolucionar el prototipo hacia una aplicación completa.

## 2. Backend: Supabase + TypeScript

**Decisión aprobada por el equipo.**

Supabase será la plataforma principal del backend y TypeScript será el lenguaje de programación de la lógica de negocio.

### Justificación

- Reduce el tiempo de desarrollo mediante servicios administrados e integrados.
- Evita configurar y mantener un servidor backend tradicional.
- Permite utilizar PostgreSQL como base de datos relacional.
- Su plan gratuito permite plantear el desarrollo y alojamiento del prototipo sin costo, dentro de sus cuotas.
- Permite integrar APIs externas mediante funciones de servidor.
- Facilita compartir conocimientos de TypeScript con el frontend.

Se evaluaron FastAPI + PostgreSQL, FastAPI + Supabase, Firebase, Node.js + Express y Cloudflare Workers + D1. Se eligió Supabase + TypeScript por su equilibrio entre velocidad de desarrollo, complejidad inicial y servicios integrados. FastAPI sigue siendo una alternativa válida para otros escenarios, pero no forma parte del stack seleccionado.

## 3. Base de datos: PostgreSQL

PostgreSQL es el motor de base de datos incluido en Supabase y, por tanto, forma parte del stack seleccionado.

### Justificación

- Modelo relacional con claves primarias, foráneas y restricciones de integridad.
- Soporte para transacciones ACID y operaciones atómicas.
- Tipos de datos adecuados para representar cantidades monetarias con precisión exacta.
- Capacidad de realizar consultas SQL, agregaciones e informes.
- Aprovecha los conocimientos previos del equipo en bases de datos relacionales.
- No requiere contratar ni administrar una instancia independiente para el prototipo.

## 4. Frontend móvil: React Native

**Tecnología seleccionada por el equipo para el frontend móvil.**

### Justificación

- Permite desarrollar aplicaciones para Android e iOS compartiendo gran parte del código.
- Es compatible con TypeScript, el lenguaje seleccionado para el backend.
- Dispone de un ecosistema amplio de componentes y librerías.
- Permite construir interfaces accesibles y utilizar capacidades de los dispositivos móviles.
- Es de código abierto y no requiere una licencia de desarrollo.
- Proporciona una base reutilizable para una futura versión comercial.

Se prefirió frente a alternativas como Flutter y Kotlin para reducir la cantidad de lenguajes que el equipo tendría que aprender. A diferencia de una solución exclusivamente web, proporciona una experiencia móvil basada en componentes nativos.

## 5. Integración financiera: Pey + CoDi

**Tecnologías obligatorias por los requisitos del Hackatón.**

- **API de Pey:** integración externa para generar solicitudes de cobro y consultar transacciones.
- **CoDi:** mecanismo de pago digital que debe integrarse en el prototipo.

Se utilizará el backend como intermediario de las solicitudes autenticadas a Pey, evitando exponer sus credenciales privadas en el frontend.

## 6. Infraestructura AWS: descartada

El equipo decidió no participar en el bounty que exige AWS CDK, Lambda con Python, API Gateway y DynamoDB.

### Justificación

- Mayor curva de aprendizaje en infraestructura cloud, permisos IAM y despliegue.
- Introducción de un modelo de datos NoSQL diferente al relacional.
- Mayor complejidad de configuración e integración.
- Riesgo de comprometer la entrega principal debido al tiempo disponible.

## 7. Resumen del stack seleccionado

| Capa | Tecnología |
| --- | --- |
| Plataforma backend | Supabase |
| Lenguaje backend | TypeScript |
| Base de datos | PostgreSQL (Supabase) |
| Frontend móvil | React Native |
| Lenguaje frontend | TypeScript, como parte del enfoque multiplataforma seleccionado |
| Integración externa | API de Pey |
| Sistema de pagos | CoDi |

La selección favorece una arquitectura administrada, relacional y multiplataforma, con TypeScript como lenguaje común. El objetivo de costo cero corresponde al desarrollo del prototipo dentro de las condiciones gratuitas aplicables, no a una garantía de operación comercial gratuita.

## Referencias técnicas oficiales

- [Supabase](https://supabase.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [React Native](https://reactnative.dev/docs/getting-started)
- [API de Pey](https://docs.pey.mx/docs/category/api-reference/)
