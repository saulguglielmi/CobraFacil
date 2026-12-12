# CobraFácil — Contexto estratégico, comercial y funcional del producto

**Proyecto:** Hackatón México 2026 — Pey y CoDi.

**Nombre provisional:** CobraFácil.

**Eslogan:** Que ninguna venta se pierda por falta de efectivo.

**Propósito de este documento:** Establecer la visión de negocio, las problemáticas que se pretenden resolver, la propuesta de valor, los diferenciadores, las necesidades de los usuarios y el comportamiento esperado del producto. Este documento deberá complementarse con una especificación técnica independiente para orientar el desarrollo de una aplicación funcional, competitiva y con potencial comercial.

## 1. Visión general del proyecto

CobraFácil es una aplicación móvil diseñada para transformar el teléfono de un pequeño comerciante mexicano en una herramienta accesible de cobro, verificación y administración de pagos.

La aplicación está pensada principalmente para personas que tienen un negocio, pero que no necesariamente cuentan con conocimientos tecnológicos, financieros o administrativos avanzados.

No se pretende desarrollar otro banco digital, una billetera electrónica, una terminal bancaria tradicional ni un sistema complejo de punto de venta.

El propósito es resolver una necesidad fundamental del comercio: concretar una venta y tener certeza de que el dinero correspondiente fue recibido.

La aplicación debe permitir que cualquier comerciante pueda aceptar pagos digitales, gestionar diferentes formas de pago dentro de una misma venta, dividir cuentas entre compradores y consultar cuánto dinero ha recibido, sin modificar innecesariamente su manera cotidiana de trabajar.

El proyecto aprovechará CoDi y los servicios de Pey como infraestructura de pagos, pero su verdadero valor estará en la experiencia comercial construida alrededor de estas herramientas.

La filosofía central del producto es:

**La tecnología debe adaptarse al comerciante, no el comerciante a la tecnología.**

## 2. Contexto económico y oportunidad de mercado

El pequeño comercio representa una parte fundamental de la economía mexicana.

De acuerdo con los Censos Económicos 2024 del INEGI, aproximadamente el 95.4% de los establecimientos contabilizados corresponden a microestablecimientos.

Por otra parte, la Encuesta Nacional de Inclusión Financiera 2024 muestra que:

- El 85.2% de la población utiliza principalmente efectivo para compras de hasta $500.
- El 73.5% utiliza principalmente efectivo para compras superiores a $500.
- El 38% conoce o ha escuchado hablar de CoDi.
- Solamente el 12.8% de quienes conocen CoDi reportó haberlo utilizado.
- El 3.5% de la población reportó haber realizado algún pago mediante transferencia en mercados, tiendas de abarrotes y establecimientos similares durante los tres meses anteriores a la encuesta.

Estas cifras muestran que existe infraestructura financiera digital, pero su incorporación al comercio cotidiano todavía presenta oportunidades importantes.

No se trata de afirmar que el efectivo desaparecerá o que todos los comerciantes rechazan la tecnología. Se trata de reconocer que muchos negocios operan bajo condiciones diferentes a las de las grandes empresas.

Un supermercado puede contar con terminales, sistemas administrativos, personal especializado y procedimientos de cobro. Un vendedor de un mercado puede depender exclusivamente de su teléfono, una libreta y su propia capacidad para atender a los clientes.

La solución debe diseñarse pensando en este segundo escenario.

## 3. El verdadero problema que se busca resolver

El problema principal no es la ausencia de mecanismos para transferir dinero.

Actualmente existen aplicaciones bancarias, transferencias SPEI, CoDi, terminales, enlaces de pago y otras herramientas financieras.

El problema es la dificultad de convertir esas herramientas en una experiencia comercial sencilla, confiable y adaptada a la operación diaria de los pequeños negocios.

Un comerciante no necesita únicamente poder recibir una transferencia. Necesita:

- Cobrar la cantidad correcta.
- Identificar a qué venta corresponde un pago.
- Confirmar que el dinero fue recibido.
- Saber si una cuenta está completamente pagada.
- Atender varios clientes sin confundirse.
- Aceptar diferentes formas de pago.
- Evitar perder ventas innecesariamente.
- Consultar sus cobros sin revisar múltiples aplicaciones.
- Continuar realizando sus actividades sin interrupciones excesivas.

La aplicación debe resolver el proceso comercial completo, no únicamente el movimiento de dinero.

## 4. Problemáticas comerciales específicas

### 4.1. Pérdida de ventas por falta de alternativas de pago

Un consumidor puede tener dinero disponible en su cuenta bancaria, pero no disponer de efectivo al momento de realizar una compra.

Si el negocio únicamente acepta efectivo, pueden ocurrir distintas situaciones:

- El cliente abandona la compra.
- Busca otro establecimiento que acepte medios digitales.
- Compra una cantidad menor.
- Debe buscar un cajero automático.
- Solicita realizar una transferencia manual.
- El comerciante entrega un producto sin haber recibido todavía el pago.

Ejemplo:

Un vendedor de frutas tiene preparada una compra de $180. El cliente solamente trae $50 en efectivo. Tiene dinero en su cuenta bancaria, pero el comerciante no dispone de una forma sencilla de cobrarle digitalmente.

La venta puede perderse aunque ambas partes quieran realizarla.

**Solución propuesta:** permitir al comerciante capturar el importe y generar una solicitud de cobro CoDi, sin adquirir una terminal física adicional. También deberá poder aceptar una parte en efectivo y otra mediante pago digital.

El valor comercial consiste en ampliar las posibilidades de concretar la venta.

### 4.2. Complejidad tecnológica para el comerciante

Muchas herramientas financieras incorporan funcionalidades que no son necesarias durante una venta cotidiana.

Un comerciante puede enfrentarse a menús extensos, términos bancarios, configuraciones complejas y procesos poco familiares.

Esto puede generar resistencia a utilizar nuevas aplicaciones, particularmente cuando el efectivo ya representa una forma de pago conocida.

La solución no debe asumir que sus usuarios tienen experiencia utilizando servicios financieros digitales.

**Solución propuesta:** una experiencia de usuario extremadamente sencilla, centrada en acciones comprensibles:

- Cobrar.
- Dividir cuenta.
- Ver cobros pendientes.
- Consultar cuánto se ha cobrado.
- Revisar movimientos.

La pantalla principal debe funcionar de manera similar a una calculadora comercial. El comerciante introduce una cantidad y elige cómo recibirla.

Las instrucciones deben evitar tecnicismos y utilizar palabras familiares.

### 4.3. Interrupciones en la operación del negocio

En muchos micronegocios, una misma persona realiza prácticamente todas las actividades.

Por ejemplo, un vendedor de tacos puede preparar alimentos, recibir pedidos, atender clientes, cobrar y entregar productos simultáneamente.

Si aceptar un pago digital implica detenerse, abrir una aplicación bancaria, buscar una transferencia y verificar información, la herramienta puede convertirse en una carga operativa.

**Solución propuesta:** confirmaciones visuales, auditivas y mediante vibración cuando exista evidencia verificable de un pago.

La aplicación puede anunciar:

“Pago recibido de 120 pesos”.

Cuando corresponda a una cuenta abierta, también puede indicar:

“Mesa número 3. Pago recibido de 200 pesos. Restan 400 pesos”.

Las alertas deben ser configurables para respetar la privacidad del comerciante y evitar anunciar importes cuando no sea conveniente.

Esta funcionalidad aporta valor porque permite continuar trabajando mientras se recibe información importante sobre las ventas.

No debe limitarse a reproducir una notificación genérica. Debe comunicar información comercial útil.

### 4.4. Desconfianza frente a comprobantes de transferencia

Cuando un cliente realiza una transferencia manual, puede mostrar una captura de pantalla como evidencia de pago.

Sin embargo, mostrar un comprobante no garantiza necesariamente que los fondos hayan sido recibidos.

El comerciante puede enfrentarse a comprobantes incorrectos, transferencias pendientes, errores de importe o intentos de fraude.

En consecuencia, algunos comerciantes prefieren no aceptar transferencias.

**Solución propuesta:** los pagos digitales deberán confirmarse mediante información verificable proveniente de la infraestructura de pagos.

La aplicación mostrará claramente si el cobro está:

- Pendiente.
- Parcialmente pagado.
- Confirmado.
- Expirado.
- Cancelado.
- En revisión por alguna inconsistencia.

No se mostrará una confirmación exitosa solamente porque el comprador abrió un enlace, escaneó un QR o presentó una captura de pantalla.

La propuesta no consiste en eliminar todos los riesgos financieros, sino en reducir la dependencia de evidencias manuales que el comerciante no puede verificar fácilmente.

### 4.5. Dificultad para identificar a qué venta corresponde un pago

Cuando un comerciante recibe varias transferencias durante el día, puede ser complicado relacionar cada movimiento bancario con una venta específica.

Ejemplo:

Dos clientes deben pagar $150 cada uno.

El comerciante recibe una transferencia de $150, pero desconoce cuál de los dos clientes la realizó.

Esto puede generar confusiones, retrasos, cobros duplicados o entregas de mercancía incorrectas.

**Solución propuesta:** organizar cada venta como una cuenta comercial independiente, con un identificador, un concepto opcional y un estado.

Cada pago debe quedar relacionado con la operación que lo originó.

El comerciante no solamente debe saber que recibió $150. Debe saber que recibió los $150 correspondientes al pedido o cliente que estaba atendiendo.

Esta diferencia es fundamental respecto de utilizar una aplicación bancaria convencional.

### 4.6. División complicada de cuentas entre compradores

En restaurantes, fondas, cafeterías y otros establecimientos es común que varias

personas consuman juntas, pero quieran pagar por separado.

La gestión manual de estas cuentas puede generar dificultades como:

- Calcular cuánto corresponde a cada persona.
- Recibir transferencias por diferentes cantidades.
- Combinar efectivo con transferencias.
- Identificar quién ya pagó.
- Determinar cuánto dinero falta.
- Evitar cobrar dos veces la misma parte.
- Confirmar que la cuenta quedó completamente liquidada.

El proceso puede complicarse especialmente cuando existe una fila de clientes o varias mesas esperando atención.

**Solución propuesta:** implementar cuentas compartidas como una extensión natural de cualquier venta.

El comerciante podrá introducir el importe total y elegir entre:

- División equitativa.
- División personalizada.
- Cobros parciales de distintos importes.
- Combinación de pagos digitales y efectivo.

El sistema mostrará siempre el total de la cuenta, cuánto se ha recibido y cuánto falta.

El comprador no tendrá que descargar CobraFácil para participar.

### 4.7. Imposibilidad de combinar diferentes métodos de pago fácilmente

No todos los compradores quieren utilizar el mismo método de pago.

Una familia puede disponer de efectivo y dinero en una cuenta bancaria. Un grupo de amigos puede preferir que algunas personas paguen en efectivo y otras digitalmente.

Cuando el comerciante no cuenta con una herramienta para combinar estos métodos, debe calcular manualmente el saldo pendiente.

**Solución propuesta:** permitir que una cuenta comercial esté integrada por múltiples pagos, independientemente de su método.

Ejemplo:

Una compra tiene un total de $500.

El cliente entrega $200 en efectivo y paga los $300 restantes mediante CoDi.

La aplicación registra el efectivo y genera una solicitud de cobro digital únicamente por el importe restante.

La cuenta se considera liquidada cuando la suma de los pagos válidos cubre el importe total.

Esta funcionalidad es especialmente importante porque la solución no debe competir contra el efectivo, sino facilitar su convivencia con los medios digitales.

### 4.8. Falta de control básico de los ingresos

Muchos comerciantes administran sus operaciones mediante libretas, anotaciones, conversaciones de WhatsApp o cálculos mentales.

Al finalizar el día, pueden tener dificultades para identificar cuánto recibieron por cada método de pago, qué cuentas quedaron pendientes o qué operaciones realizaron.

**Solución propuesta:** proporcionar un resumen comercial sencillo que permita conocer:

- Total cobrado durante el día.
- Importe recibido mediante pagos digitales.
- Importe registrado en efectivo.
- Número de cuentas liquidadas.
- Cuentas abiertas.
- Importe pendiente de cobro.
- Historial de movimientos.
- Resúmenes semanales y mensuales.

No se pretende construir un sistema contable avanzado.

Debe mostrarse información útil que ayude al comerciante a responder preguntas cotidianas.

El dinero cobrado no debe presentarse como ganancia o utilidad, porque la aplicación no necesariamente conoce los costos del negocio.

### 4.9. Costos y barreras de entrada

Algunas soluciones de cobro pueden implicar la compra de dispositivos, comisiones, contratación de servicios o condiciones que determinados micronegocios consideran poco convenientes.

Esto puede resultar especialmente relevante para negocios de importes pequeños y márgenes reducidos.

No debe afirmarse que todas las terminales tienen rentas, depósitos lentos o interfaces complicadas, porque existen competidores que ya ofrecen soluciones accesibles.

**Solución propuesta:** aprovechar las capacidades de CoDi para ofrecer una alternativa de cobro digital sin requerir una terminal física adicional.

Las operaciones CoDi no generan comisiones adicionales propias del esquema de Banco de México. Sin embargo, cualquier costo de servicios complementarios deberá informarse transparentemente.

La experiencia básica debe priorizar una barrera económica de entrada reducida.

### 4.10. Dificultad para cobrar a distancia

Muchos pequeños negocios reciben pedidos mediante WhatsApp, redes sociales o conversaciones telefónicas.

Por ejemplo:

- Una persona encarga un pastel.
- Un cliente solicita un arreglo floral.
- Un técnico necesita recibir un anticipo.
- Una tienda prepara un pedido para entregar posteriormente.

En estos casos, el comerciante puede enviar manualmente sus datos bancarios y esperar un comprobante.

**Solución propuesta:** generar enlaces de cobro asociados con pedidos, anticipos u operaciones comerciales específicas.

El comerciante puede compartirlos mediante aplicaciones de mensajería y consultar posteriormente si fueron pagados.

También deberá poder identificar el saldo restante cuando el comprador solamente haya realizado un anticipo.

## 5. Público objetivo

La aplicación deberá considerar diferentes tipos de negocio, pero conservar una misma experiencia central.

### Segmento principal: micronegocios de atención directa

- Puestos de mercados y tianguis.
- Vendedores de frutas y verduras.
- Puestos de comida.
- Tiendas de abarrotes.
- Panaderías.
- Comercios familiares.
- Pequeños establecimientos de venta al público.

Estos negocios representan el enfoque principal porque generalmente requieren operaciones rápidas, herramientas económicas y procesos de aprendizaje reducidos.

### Segmento complementario: establecimientos gastronómicos

- Taquerías.
- Fondas.
- Cafeterías.
- Restaurantes familiares.
- Negocios pequeños de alimentos y bebidas.

Para ellos, la división de cuentas, los pagos mixtos y el seguimiento de operaciones simultáneas aportan especial valor.

### Segmento complementario: trabajadores independientes

- Técnicos.
- Instaladores.
- Estilistas.
- Repartidores.
- Prestadores de servicios.
- Emprendedores que venden mediante redes sociales.

Estos usuarios pueden beneficiarse de los cobros a distancia, anticipos y comprobantes.

No se pretende desarrollar una aplicación diferente para cada segmento.

Todos comparten una necesidad fundamental: solicitar, recibir, identificar y administrar cobros.

## 6. Perfiles de usuario

### Perfil 1: Comerciante con poca experiencia tecnológica

Persona que opera un pequeño negocio y utiliza su teléfono principalmente para llamadas, mensajes y aplicaciones básicas.

Necesita cobrar rápidamente, entender si recibió el dinero y confiar en que la aplicación funciona.

No quiere aprender conceptos financieros complejos.

Su experiencia debe estar basada en botones grandes, instrucciones claras y confirmaciones fácilmente reconocibles.

### Perfil 2: Comerciante con alta actividad operativa

Persona que atiende simultáneamente a varios clientes y realiza múltiples tareas.

Necesita mantener diferentes cuentas abiertas, recibir confirmaciones sin detener sus actividades e identificar rápidamente a qué operación corresponde cada pago.

Valora especialmente la rapidez y las notificaciones auditivas.

### Perfil 3: Dueño de un pequeño restaurante

Necesita gestionar cuentas de diferentes mesas, dividir importes y combinar métodos de pago.

No necesariamente requiere un sistema completo de restaurantes con menús, inventarios y administración de cocina.

Necesita una herramienta especializada en liquidar cuentas correctamente.

### Perfil 4: Emprendedor que recibe pedidos a distancia

Realiza ventas mediante WhatsApp, redes sociales o recomendaciones.

Necesita solicitar anticipos, enviar enlaces y conocer cuándo fue recibido el dinero.

### Perfil 5: Comprador

Es el usuario secundario del producto.

Su objetivo no es administrar sus finanzas ni conocer todas las funcionalidades de CobraFácil.

Simplemente quiere realizar un pago de manera rápida, segura y comprensible.

No deberá estar obligado a descargar CobraFácil ni a crear una cuenta adicional en nuestra plataforma.

Para pagar mediante CoDi necesitará un canal bancario compatible y habilitado.

## 7. Propuesta de valor

CobraFácil permite a pequeños comerciantes aceptar, organizar y verificar cobros digitales desde su teléfono, combinándolos con los métodos de pago que ya utilizan.

La propuesta se fundamenta en seis pilares.

### Simplicidad

Reducir al mínimo la cantidad de decisiones y pasos requeridos para generar un cobro.

El usuario debe entender qué hacer sin recibir una capacitación extensa.

### Accesibilidad

Diseñar una aplicación que pueda utilizarse con diferentes niveles de experiencia tecnológica y necesidades de accesibilidad.

### Flexibilidad

Adaptar cada cuenta comercial a diferentes compradores, importes, métodos de pago y situaciones de venta.

### Confianza

Proporcionar confirmaciones verificables y estados claros.

### Continuidad operativa

Permitir al comerciante continuar atendiendo su negocio sin dedicar demasiado tiempo a administrar los pagos.

### Control comercial

Transformar los pagos recibidos en información útil sobre las operaciones del negocio.

## 8. Concepto diferenciador principal: la cuenta comercial inteligente

La aplicación no debe organizarse exclusivamente alrededor de transacciones bancarias.

Debe organizarse alrededor de cuentas comerciales.

Una cuenta comercial representa una venta, pedido, consumo o servicio que debe cobrarse.

Puede incluir:

- Un importe total.
- Una descripción opcional.
- Un identificador, nombre de cliente, pedido o número de mesa.
- Uno o varios pagos.
- Diferentes métodos de pago.
- Un importe recibido.
- Un saldo pendiente.
- Un estado de liquidación.

Este concepto permite resolver diferentes escenarios mediante una misma lógica comercial.

Una compra de frutas de $100 puede ser una cuenta con un único pago.

Una mesa de restaurante de $900 puede ser una cuenta con cuatro pagos.

Un pedido de $1,200 puede ser una cuenta con un anticipo de $400 y un pago posterior de $800.

Una venta de $350 puede incluir efectivo y CoDi.

La aplicación debe administrar todos estos casos sin obligar al comerciante a utilizar procesos completamente diferentes.

La cuenta comercial es la unidad central del producto; los pagos son los movimientos que permiten liquidarla.

Este es uno de los diferenciadores más importantes porque transforma un mecanismo de transferencia en una herramienta de gestión comercial.

## 9. Funcionalidades de negocio fundamentales

### 9.1. Registro y configuración accesible del negocio

El comerciante podrá crear una cuenta, registrar su negocio, proporcionar un nombre comercial y configurar la cuenta bancaria receptora correspondiente.

El proceso debe solicitar solamente la información necesaria.

Se deberá explicar con claridad cuándo el negocio está listo para cobrar y cuándo existe una configuración bancaria pendiente.

No se debe confundir el registro del usuario con la activación de su cuenta receptora.

La vinculación bancaria debe conservarse como funcionalidad del producto, incluso si durante las pruebas del hackatón se utiliza una cuenta oficial de demostración.

### 9.2. Cobro rápido

La pantalla principal deberá permitir:

- Introducir un importe mediante un teclado numérico.
- Agregar un concepto opcional.
- Seleccionar el tipo de cobro.
- Generar el QR o enlace correspondiente.
- Consultar el estado del pago.

El cobro individual debe ser la acción más visible de la aplicación.

Las demás funcionalidades no deben obstaculizar este flujo.

Objetivo de experiencia: después de introducir el importe, el comerciante deberá poder generar una solicitud de cobro mediante un máximo de tres acciones principales.

### 9.3. División equitativa

El comerciante introduce el importe total y el número de personas.

La aplicación calcula automáticamente cuánto corresponde a cada comprador.

Cuando existan diferencias por redondeo, se distribuirán los centavos de manera que la suma coincida exactamente con el importe original.

Cada parte podrá cobrarse individualmente y deberá presentar su propio estado.

### 9.4. División personalizada

Los compradores pueden querer pagar cantidades diferentes.

La aplicación deberá permitir asignar importes específicos sin obligar a dividir la cuenta en partes iguales.

Ejemplo:

Una cuenta de $800 se divide entre tres personas:

- Persona 1: $200.
- Persona 2: $250.
- Persona 3: $350.

El comerciante podrá consultar el avance y conocer cuáles partes siguen pendientes.

### 9.5. Pagos parciales

No todas las cuentas se liquidan inmediatamente.

La aplicación deberá permitir registrar pagos en diferentes momentos, manteniendo el importe pendiente hasta que se complete la cuenta.

Este comportamiento será útil en anticipos, pedidos personalizados y ventas compartidas.

Se trata de administrar pagos correspondientes a una venta, no de ofrecer financiamiento ni préstamos.

### 9.6. Pagos mixtos

Una cuenta podrá contener pagos en efectivo y pagos digitales.

El efectivo deberá ser registrado expresamente por el comerciante.

Los pagos digitales deberán confirmarse mediante información verificable.

La aplicación calculará el saldo restante y permitirá generar cobros únicamente por los importes correspondientes.

### 9.7. Cuentas abiertas simultáneamente

Un comerciante no debe quedar bloqueado en una pantalla esperando un pago.

Deberá poder regresar a la pantalla principal y generar nuevos cobros mientras otros continúan pendientes.

Ejemplo:

- Pedido 14: $120 pendientes.
- Mesa 3: $400 recibidos de $600.
- Pedido 15: $85 liquidados.

Cada operación deberá conservar su estado independientemente de las demás.

Esta funcionalidad es esencial para representar la realidad de un negocio con múltiples clientes.

### 9.8. Confirmación de pagos

Cada pago digital confirmado deberá actualizar su cuenta correspondiente.

La aplicación podrá mostrar una confirmación visual, reproducir un sonido, emitir una alerta de voz o generar una vibración, según las preferencias del comerciante.

La notificación debe identificar el importe y, cuando resulte útil, la operación correspondiente.

Un pago parcial no deberá provocar que una cuenta completa se marque como liquidada.

La aplicación tampoco debe prometer que las alertas funcionarán en cualquier circunstancia sin considerar permisos, conexión o restricciones del dispositivo.

### 9.9. Cobros mediante enlaces

El comerciante deberá poder compartir solicitudes de pago con clientes que no se

encuentren físicamente presentes.

El enlace deberá identificar el negocio, el importe solicitado, el concepto cuando exista y los métodos de pago disponibles.

El comprador debe tener claridad sobre a quién le está pagando.

### 9.10. Historial comercial

La aplicación deberá permitir consultar las cuentas y pagos realizados.

El historial incluirá:

- Fecha.
- Importe.
- Concepto.
- Método de pago.
- Estado.
- Información de identificación de la operación.
- Total recibido y pendiente, cuando corresponda.

El usuario podrá consultar detalles y aplicar filtros sencillos.

### 9.11. Resumen de operaciones

El comerciante deberá poder conocer cuánto ha cobrado durante el día y distinguir entre efectivo, CoDi y otros métodos compatibles.

La pantalla debe permitir identificar cuentas pendientes sin revisar individualmente todo el historial.

Los reportes semanales y mensuales serán extensiones de esta funcionalidad.

### 9.12. Comprobantes comerciales

El comerciante deberá poder consultar y compartir información de los pagos realizados.

El comprobante de CobraFácil representa un registro comercial de la operación y no debe presentarse indebidamente como una factura fiscal o un comprobante bancario oficial.

### 9.13. QR permanente del negocio

Como funcionalidad complementaria, el comerciante podrá disponer de un QR reutilizable para facilitar los cobros.

Este mecanismo deberá mantener suficiente control para identificar las operaciones, verificar importes y evitar confundir pagos recibidos con ventas específicas.

La generación de cobros con importe definido seguirá siendo la experiencia principal cuando se requiera identificar una cuenta individual.

## 10. Experiencia del comerciante

El producto debe funcionar como una herramienta de trabajo cotidiana.

La pantalla de inicio deberá permitir responder inmediatamente tres preguntas:

1. ¿Cuánto voy a cobrar?
2. ¿Cuánto he cobrado?
3. ¿Qué cobros siguen pendientes?

Las funciones secundarias deberán permanecer disponibles sin saturar la interfaz.

La navegación podría organizarse alrededor de cuatro espacios:

- Cobrar.
- Cuentas abiertas.
- Movimientos.
- Mi negocio.

La acción de cobrar debe estar siempre al alcance del usuario.

Las pantallas no deben llenarse de gráficas financieras, promociones, servicios adicionales o información que distraiga durante la atención al cliente.

En todos los procesos deberá existir claridad respecto de la siguiente acción.

Si ocurre un error, el mensaje deberá explicar qué sucedió y qué puede hacer el comerciante.

Ejemplo incorrecto:

“Error de procesamiento de transacción”.

Ejemplo correcto:

“No pudimos confirmar el pago todavía. Revisa tu conexión. No necesitas volver a cobrar por ahora”.

La aplicación debe evitar que el usuario repita una operación únicamente porque no comprendió su estado.

## 11. Experiencia del comprador

La experiencia del comprador debe ser independiente y mucho más sencilla que la del comerciante.

Su objetivo es únicamente pagar.

Dependiendo del método disponible, deberá poder escanear una solicitud CoDi desde su aplicación bancaria compatible o abrir un enlace compartido.

Cuando utilice una página de cobro, deberá encontrar:

- Nombre del negocio.
- Importe solicitado.
- Concepto, si existe.
- Método o métodos disponibles.
- Instrucciones claras.
- Estado del pago.

No se deberá exigir registro en CobraFácil.

Tampoco deberán solicitarse contraseñas bancarias ni credenciales de servicios financieros dentro de nuestra aplicación.

Una dificultad real es que no todos los consumidores conocen CoDi.

Por ello, cuando corresponda, se deberán proporcionar instrucciones breves y fáciles de seguir. La aplicación no debe afirmar que cualquier cámara de teléfono o cualquier banco permite pagar de la misma forma. La experiencia deberá adaptarse a los canales realmente compatibles.

## 12. Accesibilidad como característica central

La accesibilidad no debe presentarse como una configuración adicional que se implementa al final del desarrollo.

Debe formar parte de la identidad del producto.

El comerciante puede utilizar la aplicación mientras trabaja, bajo iluminación intensa, en ambientes ruidosos, con una sola mano o con diferentes niveles de experiencia tecnológica.

Por ello, se deberán considerar:

- Botones grandes y fáciles de pulsar.
- Contraste adecuado.
- Importes visibles.
- Textos comprensibles.
- Navegación consistente.
- Iconos acompañados de palabras.
- Confirmaciones auditivas opcionales.
- Vibraciones configurables.
- Compatibilidad con tamaños de texto accesibles.
- Mensajes que no dependan exclusivamente del color.
- Procesos de recuperación cuando el usuario cometa un error.

La experiencia deberá transmitir confianza desde el primer uso.

No se pretende simplificar únicamente para personas mayores. La facilidad de uso beneficia a cualquier comerciante que trabaja bajo presión o dispone de poco tiempo.

## 13. Diferenciación frente a soluciones existentes

La aplicación no debe fundamentar su originalidad en afirmar que nadie más ofrece pagos digitales, enlaces, códigos QR, división de cuentas o confirmaciones.

Estas funcionalidades existen individualmente en diferentes productos.

El diferenciador debe ser la forma en que se integran alrededor de las necesidades de los micronegocios.

### Frente a una aplicación bancaria

Una aplicación bancaria permite recibir y consultar movimientos financieros.

CobraFácil pretende añadir contexto comercial a esos movimientos, relacionándolos con ventas, pedidos, cuentas compartidas y saldos pendientes.

### Frente a una terminal de cobro

Las terminales permiten aceptar determinados medios de pago y algunas también incluyen herramientas comerciales avanzadas.

CobraFácil propone una experiencia centrada en el teléfono del comerciante, CoDi, pagos mixtos, seguimiento de cuentas y accesibilidad, sin requerir una terminal física adicional para su funcionamiento principal.

### Frente a un sistema de punto de venta

Los sistemas de punto de venta pueden incluir inventarios, catálogos, facturación, empleados, reportes y administración comercial avanzada.

CobraFácil se concentra en negocios que necesitan gestionar sus cobros sin necesariamente implementar un sistema administrativo completo.

### Frente a aplicaciones para dividir gastos entre amigos

Las aplicaciones de gastos compartidos suelen enfocarse en determinar cuánto se deben las personas entre sí.

CobraFácil se enfoca en que el establecimiento reciba el importe completo de una venta.

El negocio mantiene el control de la cuenta y cada comprador puede pagar directamente la parte que le corresponde.

No es necesario que una persona pague todo y después persiga a sus amigos para recuperar su dinero.

### Frente a generadores de QR

Un generador de QR facilita solicitar un pago.

CobraFácil pretende administrar el ciclo comercial completo: desde la creación de la cuenta hasta su liquidación y registro.

La ventaja competitiva debe demostrarse mediante situaciones reales de uso, no mediante afirmaciones de exclusividad que todavía no se han comprobado.

## 14. Diferenciadores que deben recibir mayor atención

### Diferenciador 1: Unificar distintos tipos de cobro

La misma herramienta permite administrar una venta individual, una cuenta compartida, un anticipo o una combinación de efectivo y pago digital.

Esto evita que el comerciante tenga que improvisar procedimientos diferentes para cada cliente.

### Diferenciador 2: Cobrar sin interrumpir el trabajo

Las notificaciones identifican pagos y operaciones mientras el comerciante continúa atendiendo su negocio.

### Diferenciador 3: Certeza sobre el estado comercial

La aplicación muestra no solamente que existe un pago, sino a qué cuenta pertenece y cuánto falta para liquidarla.

### Diferenciador 4: El comprador no adopta otra plataforma obligatoriamente

Solamente el comerciante necesita utilizar CobraFácil como herramienta de trabajo.

El comprador utiliza los canales compatibles para completar su pago.

Esto reduce una barrera importante de adopción.

### Diferenciador 5: Convivencia entre efectivo y tecnología

El producto reconoce que el efectivo sigue siendo parte fundamental del comercio mexicano.

No obliga al comerciante ni a sus clientes a abandonar ese método de pago.

### Diferenciador 6: Diseño para personas reales, no solamente para usuarios expertos

La accesibilidad se traduce en menor esfuerzo, instrucciones sencillas, menos decisiones y mayor claridad durante el cobro.

### Diferenciador 7: Control sin complejidad administrativa

El negocio puede obtener información sobre sus ingresos cobrados y operaciones pendientes sin implementar una plataforma contable completa.

## 15. Escenarios de uso que deben orientar el desarrollo

### Escenario A: La frutería que recupera una venta

Un cliente compra $180 de fruta, pero solamente tiene $50 en efectivo.

El comerciante registra los $50 y genera un cobro CoDi por $130.

Cuando el pago digital se confirma, la aplicación informa que la cuenta de $180 quedó liquidada.

Valor demostrado: flexibilidad y posibilidad de evitar una venta perdida.

### Escenario B: El restaurante que divide una cuenta

Cuatro personas consumen $860.

Una paga $200 en efectivo, otra paga $160 y las dos restantes pagan $250 cada una mediante CoDi.

La aplicación muestra el progreso de la cuenta y confirma cuándo se completa el importe total.

Valor demostrado: división personalizada, pagos mixtos y seguimiento comercial.

### Escenario C: El vendedor que continúa trabajando

Un vendedor de tacos genera un cobro de $120.

Mientras prepara otro pedido, recibe una notificación auditiva identificando el pago confirmado.

No tiene que detener su actividad para consultar manualmente cada movimiento bancario.

Valor demostrado: continuidad operativa.

### Escenario D: Dos ventas del mismo importe

Un negocio tiene dos pedidos abiertos de $150.

Se recibe un pago asociado al pedido 21.

La aplicación actualiza exclusivamente esa cuenta y mantiene pendiente el pedido 22.

Valor demostrado: identificación de pagos y prevención de confusiones.

### Escenario E: El negocio que recibe anticipos

Una repostería recibe un pedido de $1,200.

Comparte una solicitud de anticipo de $400.

Cuando el comprador paga, la cuenta muestra $400 recibidos y $800 pendientes.

Posteriormente puede generar el cobro restante.

Valor demostrado: administración de pedidos y cobros a distancia.

### Escenario F: Un pago que todavía no se confirma

Un comprador asegura haber realizado el pago.

La aplicación aún no dispone de una confirmación verificable.

La cuenta permanece pendiente o en verificación y permite recuperar su estado posteriormente.

Valor demostrado: confianza e integridad comercial.

### Escenario G: El cierre del día

Un comerciante consulta los movimientos registrados durante su jornada.

La aplicación le muestra los cobros digitales confirmados, el efectivo registrado, las cuentas liquidadas y las operaciones pendientes.

Valor demostrado: control comercial básico.

## 16. Reglas comerciales indispensables

- Cada cuenta debe pertenecer al negocio correspondiente.
- Los importes solicitados deben ser válidos y mayores a cero.
- La suma de las partes de una cuenta dividida debe coincidir con el importe total.
- Una cuenta solamente se considerará liquidada cuando se cubra su importe mediante pagos válidos.
- Los pagos digitales no podrán confirmarse manualmente como si fueran transacciones verificadas.
- El efectivo deberá registrarse explícitamente y distinguirse de los pagos digitales.
- Un pago no deberá contabilizarse dos veces.
- Una confirmación parcial no deberá cerrar una cuenta completa.
- Las cuentas canceladas, expiradas o con incidencias deberán conservar información suficiente para su seguimiento.
- Los pagos excedentes, tardíos o inconsistentes deberán identificarse claramente.
- Una cuenta con pagos recibidos no podrá desaparecer del historial sin conservar su registro.
- La aplicación no deberá mostrar cobros pendientes como dinero efectivamente recibido.
- Las operaciones de demostración deberán diferenciarse de las ventas reales de un comercio.
- Los usuarios solamente deberán acceder a la información comercial que les corresponda.
- La aplicación no custodiará dinero ni ofrecerá créditos o servicios financieros no autorizados.
- Las devoluciones, cuando estén disponibles, deberán utilizar procedimientos compatibles con el proveedor. No se prometerán reembolsos automáticos sin verificar su disponibilidad.

## 17. Manejo de situaciones problemáticas

Una herramienta comercial confiable debe considerar que las operaciones no siempre suceden correctamente.

### Pérdida de conexión

El comerciante deberá poder recuperar posteriormente el estado de las operaciones.

Sin conexión no se garantizará la creación ni confirmación de nuevos cobros digitales.

La aplicación no debe inventar confirmaciones para mantener una apariencia de funcionamiento.

### Pago duplicado

Si se recibe repetidamente una notificación sobre la misma transacción, el importe no debe sumarse nuevamente.

Si se reciben dos pagos reales distintos por una cuenta que ya estaba liquidada, deberán identificarse como una incidencia comercial.

### Pago insuficiente

La cuenta conservará el saldo pendiente.

### Pago excedente

La aplicación notificará la diferencia y conservará evidencia de los importes recibidos.

### Cobro expirado

El comerciante deberá poder consultar su estado y generar una nueva solicitud cuando corresponda, evitando crear cobros adicionales innecesarios.

### Cancelación

Cancelar una solicitud no equivale a devolver un pago ya recibido.

La aplicación deberá comunicar claramente esta diferencia.

### Comprador sin un canal compatible

La aplicación deberá mostrar alternativas realmente disponibles, como efectivo u otros medios integrados y verificados.

No debe prometer compatibilidad universal.

Estas situaciones forman parte del producto, porque la confianza comercial depende de cómo responde la aplicación cuando algo sale mal.

## 18. Estrategia de adopción

Uno de los mayores retos del proyecto no será solamente desarrollar la aplicación, sino lograr que los comerciantes quieran utilizarla.

La adopción deberá comenzar con una propuesta fácil de comprender:

“Puedes recibir pagos desde tu teléfono, saber cuándo te pagaron y controlar tus cobros”.

No conviene comenzar explicando APIs, servicios financieros, infraestructura SPEI o conceptos técnicos.

El primer contacto debe demostrar una utilidad inmediata.

### Primer uso

El comerciante registra su negocio, configura lo necesario para recibir pagos y aprende a generar su primer cobro.

La aplicación deberá ofrecer orientación breve y contextual.

Puede existir una demostración claramente identificada que permita aprender antes de operar con dinero real.

### Uso recurrente

Una vez que el comerciante domine los cobros individuales, descubrirá de manera progresiva funciones como división de cuentas, enlaces, historial y pagos mixtos.

La aplicación no debe exigir aprender todas sus funcionalidades para comenzar a utilizarla.

### Difusión dentro del comercio local

Una estrategia futura podría incluir material identificativo para establecimientos que acepten CoDi, demostraciones en mercados, recomendaciones entre comerciantes y apoyo durante la configuración inicial.

La posibilidad de mostrar un letrero con un QR o una indicación de que se aceptan pagos digitales puede ayudar a que los compradores conozcan la alternativa.

## 19. Potencial de negocio y sostenibilidad

El propósito inmediato es competir en el hackatón mediante una aplicación funcional con impacto comercial y social.

Sin embargo, el producto debería contar con una visión sostenible después del concurso.

Una hipótesis de modelo comercial consiste en mantener accesibles las funcionalidades esenciales de cobro y ofrecer herramientas complementarias de administración a los negocios que necesiten mayores capacidades.

Posibles servicios complementarios futuros:

- Reportes comerciales avanzados.
- Exportación de movimientos.
- Administración de múltiples establecimientos.
- Gestión de colaboradores y permisos.
- Conciliación avanzada.
- Personalización comercial.
- Integración con sistemas existentes.

La monetización deberá estudiarse sin eliminar la principal ventaja del producto: una barrera de entrada reducida.

No se debe asumir que los comerciantes pagarán una suscripción antes de validar su disposición a hacerlo.

Tampoco deben incorporarse comisiones o condiciones que contradigan las reglas de los servicios de pago utilizados.

La propuesta comercial inicial deberá demostrar que existe un problema frecuente, que los comerciantes valoran su solución y que utilizarían la aplicación de manera recurrente.

## 20. Impacto esperado

### Impacto económico

Facilitar que pequeños negocios concreten ventas mediante mayores alternativas de pago.

Reducir el tiempo dedicado a verificar y organizar cobros.

Mejorar la identificación de operaciones pendientes.

### Impacto social

Acercar los pagos digitales a comerciantes con diferentes niveles de experiencia tecnológica.

Promover una inclusión financiera centrada en la utilidad y no únicamente en la disponibilidad de servicios financieros.

Evitar excluir a compradores que prefieren seguir utilizando efectivo.

### Impacto comercial

Fortalecer la confianza entre comerciantes y compradores.

Mejorar la experiencia de pago.

Ofrecer herramientas básicas de administración que puedan incorporarse progresivamente al negocio.

### Impacto sobre la adopción de CoDi

Convertir CoDi en una herramienta útil para actividades comerciales recurrentes.

La aplicación no deberá limitarse a presentar CoDi como un método de pago disponible.

Deberá construir experiencias donde CoDi permita resolver problemas concretos relacionados con ventas, pagos compartidos, anticipos y confirmaciones.
Todos estos impactos representan resultados esperados, no beneficios demostrados todavía.


## 21. Indicadores de éxito

El éxito del proyecto no debe medirse exclusivamente por la cantidad de funcionalidades desarrolladas.

Deberá evaluarse mediante su capacidad para generar valor comercial.

Indicadores recomendados:

- Tiempo promedio para generar una solicitud de cobro.
- Porcentaje de comerciantes capaces de realizar su primer cobro sin ayuda.
- Porcentaje de cobros completados.
- Tiempo transcurrido entre la recepción del pago y su visualización en la aplicación.
- Número de cuentas compartidas liquidadas correctamente.
- Número de pagos mixtos utilizados.
- Importe efectivamente recibido.
- Cantidad de comercios que regresan a utilizar la aplicación.
- Ventas que los comerciantes identifican como posiblemente recuperadas gracias a una alternativa digital.
- Frecuencia de errores y confusiones durante el proceso.
- Percepción de confianza y facilidad de uso.

La métrica principal propuesta es el número de cuentas comerciales correctamente liquidadas por comercio activo durante un periodo.

Esta métrica representa mejor el valor del producto que el número de códigos QR generados.

## 22. Validación con comerciantes reales

Para fortalecer la propuesta ante el jurado, se recomienda realizar entrevistas y pruebas con comerciantes reales.

No es necesario comenzar con una investigación de cientos de participantes.

Una validación inicial con cinco a diez comerciantes puede aportar evidencia cualitativa útil, aunque no será representativa de todo México.

Se recomienda incluir puestos de mercados, tiendas, vendedores de comida y pequeños restaurantes.

Preguntas sugeridas:

- ¿Qué métodos de pago acepta actualmente?
- ¿Recuerda alguna venta que no pudo concretar por falta de efectivo?
- ¿Qué hace cuando un cliente quiere pagar mediante transferencia?
- ¿Cómo verifica que recibió el dinero?
- ¿Alguna vez tuvo una confusión relacionada con un comprobante?
- ¿Tiene dificultades para identificar pagos de diferentes clientes?
- ¿Cómo administra las cuentas compartidas?
- ¿Cómo conoce cuánto cobró durante el día?
- ¿Qué le impediría utilizar una aplicación de cobro?
- ¿Qué necesitaría para confiar en ella?

Posteriormente se podrá mostrar la aplicación sin explicar cada acción y observar si el comerciante logra generar un cobro.

Es importante no inducir las respuestas.

Las entrevistas deberán buscar evidencia tanto a favor como en contra de la propuesta.

Los testimonios, mediciones y resultados solamente deberán presentarse como reales cuando hayan sido obtenidos.

## 23. Alineación con los criterios del hackatón

### Uso de CoDi y API de Pey — 30%

CoDi será una parte central del producto y no una integración secundaria.

Deberá demostrarse mediante cobros reales, confirmaciones y aplicación de los pagos a cuentas comerciales individuales o compartidas.

### Impacto y relevancia — 25%

El proyecto atiende las necesidades de pequeños comerciantes que pueden enfrentar barreras para incorporar pagos digitales.

Su impacto esperado deberá relacionarse con ventas, facilidad de cobro, confianza y control comercial.

### Ejecución técnica — 15%

Desde el punto de vista de negocio, la aplicación deberá ser confiable y

conservar la integridad de las cuentas y los pagos.

Los aspectos técnicos se establecerán en un documento complementario.

### Experiencia y diseño — 15%

La accesibilidad, rapidez, claridad de los estados y reducción de pasos deberán demostrarse mediante situaciones reales de uso.

### Originalidad — 15%

La originalidad deberá concentrarse en la combinación coherente de cuentas comerciales inteligentes, pagos mixtos, división de cuentas, confirmaciones contextuales y una experiencia diseñada para micronegocios.

No deberá depender únicamente de una funcionalidad aislada.

## 24. Funcionalidades protagonistas y complementarias

El producto deberá conservar todo el alcance establecido, pero distinguir qué funcionalidades comunican su identidad principal.

Las experiencias protagonistas serán:

- Cobros individuales rápidos mediante CoDi.
- Confirmaciones de pago verificables.
- Cuentas comerciales independientes.
- División de cuentas.
- Pagos mixtos.
- Seguimiento de cobros pendientes.
- Confirmación auditiva contextual.

Las funcionalidades complementarias incluyen registro, configuración bancaria, historial, resúmenes, enlaces de cobro, comprobantes, preferencias de accesibilidad y QR permanente.

Estas funciones complementarias aportan utilidad y completan el producto.

Sin embargo, no deben quitar protagonismo a los problemas principales.

La aplicación deberá evitar funcionalidades que no pertenezcan directamente a la gestión de cobros, como préstamos, inversiones, redes sociales, inventarios complejos o sistemas contables completos.

## 25. Experiencia ideal para la demostración del hackatón

La presentación debe contar una historia comercial, no limitarse a enseñar pantallas.

El primer escenario puede mostrar a un vendedor de frutas que recibe a un cliente sin suficiente efectivo.

El comerciante registra una parte en efectivo, genera un cobro digital por el importe restante y recibe una confirmación real.

La aplicación identifica que la venta quedó completamente liquidada.

El segundo escenario puede presentar una taquería donde tres personas deben pagar diferentes cantidades.

Se crea una cuenta compartida y se muestra cómo cambia el saldo pendiente conforme se reciben los pagos.

Mientras existe una cuenta abierta, el comerciante puede generar otra solicitud

para un nuevo cliente.

Finalmente, se muestra el resumen del negocio y la identificación de las operaciones realizadas.

La presentación deberá comunicar:

- Qué problema existía.
- Cómo se realizaba anteriormente el proceso.
- Qué cambia mediante CobraFácil.
- Cómo interviene CoDi.
- Qué beneficio obtiene el comerciante.
- Por qué el comprador también obtiene una mejor experiencia.

Los pagos reales de demostración que utilicen una cuenta de pruebas de Pey deberán realizarse con montos mínimos y señalarse claramente.

No deberá afirmarse que se trata de ingresos reales del comerciante cuando el dinero se envía a una cuenta de pruebas.

## 26. Principios para evaluar nuevas funcionalidades

Cualquier propuesta de funcionalidad deberá responder estas preguntas:

1. ¿Resuelve una dificultad real del comerciante o del comprador?
2. ¿Ayuda a concretar, identificar, verificar u organizar una venta?
3. ¿Reduce trabajo manual?
4. ¿Disminuye la posibilidad de confusiones?
5. ¿Puede utilizarse sin conocimientos avanzados?
6. ¿Mantiene una experiencia sencilla?
7. ¿Aprovecha de manera adecuada la infraestructura de pagos?
8. ¿Puede demostrarse su beneficio?

Si una funcionalidad no cumple un propósito comercial claro, deberá reconsiderarse.

La aplicación no debe incorporar características únicamente porque resultan impresionantes desde el punto de vista técnico.

## 27. Resumen de la identidad del producto

CobraFácil es una herramienta móvil de gestión de cobros diseñada para pequeños comerciantes mexicanos.

Su propósito es facilitar que los negocios puedan concretar ventas sin depender exclusivamente del efectivo y administrar diferentes formas de pago mediante una experiencia sencilla.

El núcleo del producto es la cuenta comercial, que permite agrupar pagos individuales, compartidos, parciales y mixtos.

Su principal ventaja esperada es la combinación de accesibilidad, simplicidad, confianza y flexibilidad comercial.

CoDi proporciona la infraestructura de pago; Pey facilita su integración; CobraFácil transforma esas capacidades en una experiencia útil para el comercio cotidiano.

El proyecto busca demostrar que la inclusión financiera no consiste solamente en crear más servicios financieros, sino en hacer que los servicios existentes puedan utilizarse de manera natural en situaciones reales.

## 28. Instrucciones para complementar este documento con el contexto técnico

Este documento debe considerarse la referencia principal de negocio para el desarrollo de la aplicación.

Al combinarlo con la documentación técnica, se deberá:

- Mantener al comerciante como usuario principal.
- Conservar la cuenta comercial como concepto central.
- Traducir las necesidades comerciales en funcionalidades concretas.
- Diseñar las pantallas según los escenarios reales descritos.
- Identificar los requisitos de negocio que corresponden a cada módulo.
- Establecer criterios de aceptación verificables.
- Revisar la compatibilidad real de los medios de pago.
- Distinguir las funcionalidades confirmadas de aquellas que requieren validación.
- Evitar que las decisiones técnicas alteren innecesariamente la propuesta de valor.
- Conservar un diseño consistente y accesible.
- Priorizar el funcionamiento completo de las experiencias comerciales.
- Documentar cualquier limitación, decisión o cambio de alcance.

La solución final deberá evaluarse desde la perspectiva del comerciante.

La pregunta principal no será únicamente si la aplicación funciona, sino si mejora la manera en que una persona cobra y administra las ventas de su negocio.

# Fuentes de referencia

- INEGI y CNBV: Encuesta Nacional de Inclusión Financiera 2024. https://www.inegi.org.mx/programas/enif/2024/
- INEGI: Censos Económicos 2024. https://www.inegi.org.mx/programas/ce/2024/
- Banco de México: Información sobre CoDi. https://www.banxico.org.mx/sistemasde-pago/codi-cobro-digital-banco-me.html
- Pey: Documentación oficial. https://docs.pey.mx/
- Hackatón México: Reglas oficiales y criterios de evaluación. https://hackatonmexico.com/reglas

**CobraFácil. Que ninguna venta se pierda por falta de efectivo.**
