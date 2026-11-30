# Primera POC: contrato y evidencia de CinemaSeat

**Implementada, con comprobaciones automatizadas y revisión funcional acotada en Edge aprobadas.** La primera POC permite completar cartelera → función → asientos → resumen → pago simulado → confirmación con Usuario A/B. Esta autorización sustituye el límite anterior de bienvenida mínima, sin ampliar los [RF](../RF.md), [RNF](../RNF.md) ni añadir fallos didácticos deliberados. Este documento y los [tipos compartidos](../../src/app/api/cinema/contracts.ts) fijan la frontera entre backend y UI. La evidencia al final distingue lo comprobado por HTTP de lo aún pendiente.

> **Base histórica `8bf131c`.** Las comprobaciones y cifras de este documento corresponden a la primera POC. La [actualización de catálogo y UX](catalogo-real-ux.md) conserva compras y contratos, añade metadatos opcionales de presentación y un diálogo previo al envío; su verificación integrada sigue pendiente. La tabla `Movie` de abajo describe los seis campos base que siguen siendo válidos, no excluye los opcionales de esa actualización.

## Alcance y ejecución

- Una demostración local con un proceso Next.js/Node.js 24 y un archivo SQLite persistente, fuera de `public/`. UI y servidor se comunican por HTTP; solo el servidor accede a SQLite. Sin paquetes, servicios ni autenticación pública nuevos.
- «Comenzar demostración» permite elegir `A` o `B`; los nombres son **Usuario A** y **Usuario B**. Cada pestaña conserva su propia identidad y selección, sin sincronizarlas con otra pestaña. Ambas consultan el mismo servidor/base; la identidad enviada no demuestra autenticación ni autorización para un despliegue público.
- La primera POC utiliza tres películas ficticias y carteles generados localmente a partir del `Movie.id`, sin token adicional ni recursos de terceros. Se preservan como registros históricos. La actualización acordada añade diez películas reales con metadatos y carteles atribuidos a fuente pública, mediante carga aditiva versionada; [procedencia documentada](../sources/cartelera-multicines.md) al 29 de noviembre de 2026: ocho títulos corroborados en Scala oficial y diez en CineYa CCI, sin afirmar cartelera oficial completa ni vigencia posterior. Salas, funciones, identidades y precios siguen siendo ficticios, no una oferta de Multicines. Las funciones precargadas usan las fechas estables **15 y 16 de junio de 2030**; no caducan según el reloj del equipo ni se regeneran al reiniciar. No se capturan datos personales, bancarios ni dinero real.
- UI según [CinemaSeat](../../design/system.md) y su [referencia de componentes](../../design/visual-guide/01-componentes.html): tokens existentes, estados con texto, teclado, foco, adaptación móvil/escritorio. Sin administración, historial de compras, cancelaciones, emisión oficial ni recuperación de compras pendientes.

## Contrato HTTP cerrado

Las rutas siguientes están implementadas como Route Handlers Node.js. Se conserva `/api/health` sin cambiar su contrato. Tipos importados con `import type`; el archivo compartido no contiene valores ejecutables, validadores ni acceso a datos. Los tipos no sustituyen la validación del servidor.

JSON directo, sin envoltorio `data`; `Content-Type: application/json` y `Cache-Control: no-store` para lecturas, compras y errores. Identificadores opacos, cadenas no vacías; importes enteros no negativos en centavos USD. `date` usa `YYYY-MM-DD` y `time` usa `HH:mm`, horarios locales ficticios de la demo, sin conversión de zona horaria ni regla nueva de caducidad. `format` es una etiqueta de catálogo (datos iniciales: `2D`, `3D`).

| Método y ruta exacta | Éxito y cuerpo | Fallos públicos |
| --- | --- | --- |
| `GET /api/cinema` | **200** `Catalog`: `{movies: Movie[], functions: CinemaFunction[]}` | **503** `CinemaError` |
| `GET /api/cinema/functions/[id]` | **200** `FunctionAvailability`: `{function: CinemaFunction, seats: Seat[], revision: number}` | **404** función inexistente; **503** infraestructura |
| `POST /api/cinema/purchases` | **201** `ConfirmedReservation`, también al repetir una compra idéntica ya confirmada | **400**, **404**, **409**, **422**, **503**, descritos abajo |
| `GET /api/cinema/functions/[id]/events` | **200**, flujo `text/event-stream` descrito abajo | Antes de abrir: **404** función inexistente o **503**, JSON `CinemaError` |

En todas las rutas `[id]` se sustituye por el identificador de función codificado como segmento URL. Un catálogo vacío responde 200 con listas vacías. Una función agotada permanece consultable, con `availableSeats: 0`; no se oculta ni se reserva un asiento ocupado.

### Formas JSON

| Tipo | Campos exactos |
| --- | --- |
| `Movie` | `id`, `title`, `synopsis`, `genre`, `durationMinutes`, `classification` |
| `CinemaFunction` | `id`, `movieId`, `date`, `time`, `roomName`, `format`, `basePriceCents`, `currency`, `availableSeats` |
| `Seat` | `id`, `row`, `number`, `kind` (`standard`/`premium`), `priceCents`, `occupied` |
| `PurchaseRequest` | `requestId`, `user` (`A`/`B`), `functionId`, `seatIds`, `paymentMethod` (`digital`/`cash`), `paymentResult` (`success`/`failure`) |
| `ConfirmedReservation` | `id`, `user`, `name`, `functionId`, `seats` (`ReservationSeat[]`: todos los campos de `Seat` excepto `occupied`), `totalCents`, `currency` (`USD`), `method` (`digital`/`cash`), `status` (`confirmed`) |
| `CinemaError` | Solo `{error: string}`; mensaje público en español, sin excepciones, SQL, rutas locales ni trazas |

`row` es la etiqueta de fila, `number` el número positivo de butaca; juntos describen la distribución, ordenada por fila y número. `Seat.id` es único dentro de la función. `availableSeats` cuenta los asientos no ocupados. `revision` es un entero no negativo, monotónico por función: aumenta en la misma transacción que confirma una compra, nunca por selección local o pago fallido. No equivale a una reserva ni a un bloqueo optimista exigido al cliente.

Ejemplo de envío (los identificadores se toman del catálogo/mapa):

```json
{"requestId":"1aa55db9-6b18-4ca8-87ab-cd722f42d2d8","user":"A","functionId":"funcion-demo","seatIds":["A1"],"paymentMethod":"digital","paymentResult":"success"}
```

### Compra: validación, errores y repetición segura

El servidor valida JSON y tipos antes de operar: UUID en `requestId`, usuario/modalidad/resultado enumerados, función no vacía y `seatIds` no vacío de cadenas no vacías sin duplicados. No se fija un máximo comercial de asientos. Los campos de entrada son los del contrato; no se aceptan campos adicionales (incluidos precios, totales o nombre).

| Estado | Condición y efecto |
| --- | --- |
| **400** | JSON ilegible o entrada inválida, campos adicionales, selección vacía o duplicada. Sin reserva. |
| **404** | Función inexistente o algún asiento que no pertenece a ella. Sin reserva. |
| **409** | Algún asiento ya ocupado o `requestId` de una confirmación anterior reutilizado con contenido distinto. Sin nueva reserva ni ocupación parcial. |
| **422** | Entrada y disponibilidad válidas, pero `paymentResult: failure`. Solo `CinemaError`, sin reserva, ocupación ni incremento de revisión. |
| **503** | SQLite/servicio no disponible; error sanitizado. Una respuesta perdida o fallo de comunicación no demuestra si hubo confirmación: repetir exactamente la misma solicitud con el mismo `requestId`. |

Orden de evaluación: validar entrada (**400**); buscar una confirmación por `requestId` y devolverla (**201**) si coincide o rechazar (**409**) si difiere; comprobar función/asientos (**404**); disponibilidad (**409**); resultado simulado (**422**); confirmar (**201**). Una avería de infraestructura puede producir **503** en cualquiera de los pasos que acceden a SQLite.

El cliente crea un UUID al enviar y conserva el cuerpo para un reenvío idéntico ante resultado incierto; deshabilita envíos mientras espera. La comparación incluye usuario, función, conjunto de asientos (sin importar orden), modalidad y resultado. La clave se guarda únicamente con la confirmación, de forma atómica y única; un reenvío idéntico devuelve la misma reserva sin cobrar/ocupar dos veces ni aumentar la revisión. Tras un fallo conocido, corregir selección, modalidad o resultado inicia un nuevo envío con otro UUID. No hay endpoint de recuperación, compra pendiente ni política de expiración de claves.

El backend calcula precios y total desde sus datos. La UI muestra el resumen y total antes de enviar usando `Seat.priceCents`; no calcula tarifas alternativas ni confía al servidor un total del cliente. La confirmación devuelve la instantánea autorizada de asientos e importes. No existe reserva provisional: el único estado persistido de reserva es `confirmed`, después del pago simulado exitoso (digital o caja).

## Selección, integridad y tarifas ficticias

La selección es una **intención local**, no exclusividad: se conserva al avanzar/retroceder y durante el pago, sin TTL, bloqueo temporal, limpieza por abandono ni garantía de conservarla tras recargar/cerrar la pestaña. RF-014/RF-018 se interpretan según el acuerdo S3/S4: mantener la intención mientras se recorre el flujo, no impedir que otra sesión pague esos asientos.

Si otra pestaña confirma primero, el asiento pasa a ocupado en ambas; se informa el conflicto y se permite revisar/corregir, sin borrado silencioso de la intención ni nueva compra automática. Un fallo simulado conserva la selección para corregir/reintentar. El éxito muestra la confirmación y sus asientos ocupados; volver a cartelera inicia otra selección.

La validación de disponibilidad y la escritura de **todos** los asientos, reserva, clave de solicitud y revisión deben compartir una transacción SQLite. Restricciones únicas de asiento por función y de `requestId` protegen contra carreras. La primera transacción confirmada ocupa los asientos; otra solicitud incompatible obtiene 409, sin reserva parcial. Esto implementa RN-001/002/004/006 e integridad, no una nueva política de prioridad, bloqueo o resolución comercial.

Ejemplos de datos iniciales, no tarifas reales ni precios provenientes del diseño:

| Formato | `basePriceCents` | Estándar (`priceCents`) | Premium (`priceCents`) |
| --- | --- | --- | --- |
| 2D | 800 | 800 (USD 8,00) | 1100 (USD 11,00) |
| 3D | 1000 | 1000 (USD 10,00) | 1300 (USD 13,00) |

El precio base ya incluye el formato; premium añade 300 centavos. El total suma los precios finales de los asientos, sin recargos, impuestos ni descuentos nuevos. Así se representa RN-005 sin pagos reales.

## SSE y dos sesiones independientes

`GET /api/cinema/functions/[id]/events` abre un `EventSource` del navegador. Tras conectar o reconectar, el servidor emite inmediatamente la instantánea completa y después otra cuando cambia la revisión persistida:

```text
event: availability
data: {"function":{...},"seats":[...],"revision":1}

```

El ejemplo ilustra el encuadre, no JSON literal: `data` es exactamente `FunctionAvailability`, igual que GET detalle, con todos los asientos y metadatos actualizados. No son deltas ni un envoltorio de eventos; el servidor termina cada evento con una línea vacía. Puede comparar periódicamente la revisión SQLite para detectar cambios en la base compartida, sin depender únicamente de eventos en memoria. No se fija intervalo contractual, latencia máxima ni volumen de concurrencia.

Si falla la lectura una vez abierto el flujo, emite `event: unavailable` con `data: {"error":"Disponibilidad no disponible"}` y cierra el flujo; no intenta cambiar el estado HTTP ya enviado. No utiliza `event: error` para datos de aplicación. Los fallos de transporte se detectan en `EventSource.onerror`; la UI avisa que la disponibilidad no está actualizada y mantiene la intención sin presentarla como confirmación. `EventSource` reconecta automáticamente mientras siga abierto; al cambiar de función o desmontar, la UI cierra la suscripción anterior.

No hay replay ni dependencia de `Last-Event-ID`: cada conexión obtiene el estado completo actual. La UI ignora revisiones anteriores para la misma función, reemplaza instantáneas completas y actualiza también el conteo de esa función en el catálogo local. Una lectura nueva de catálogo obtiene los conteos persistidos; no se añade un flujo global. Tras 409 se consulta el detalle para reconciliar. La validación transaccional al pagar sigue siendo obligatoria aunque SSE esté conectado.

## Cobertura y límites verificables

El recorrido de primera POC está implementado, sin ampliar RF/RNF. Se observaron `npm run lint`, `npm run typecheck` y `npm run build` con salida 0, y `npm test` con **24/24 aprobadas, cero fallos y cero omisiones**. Una verificación independiente reprodujo las 20 pruebas funcionales/estructurales anteriores y las dos guardas nuevas de lint y no encontró bloqueantes para la demo local en sus comprobaciones HTTP. Además, Edge headless 158 mediante CDP completó el recorrido principal sin excepciones JavaScript: A/B independiente, selección al volver/avanzar y tras conflicto, resumen de USD 19,00, fallo/éxito digital y caja, reenvío con el mismo UUID tras perder una respuesta y actualizaciones SSE. En escritorio (1440 px), móvil (375 px) y texto al 200 % no hubo desbordamiento de página; la muestra midió asientos de 80 × 56 px y botones de al menos 44 px. Es revisión acotada, no auditoría de seguridad, zoom nativo, lector de pantalla ni certificación WCAG.

| Requisitos originales | Evidencia y límite |
| --- | --- |
| RF-001–008 | Catálogo/detalle y conteos persistidos comprobados por HTTP; recorrido principal de ficha/navegación comprobado en Edge, sin promesa multinavegador. |
| RF-009–014, RF-018 | Disponibilidad HTTP y ausencia de exclusividad durante selección; selección, conservación al volver/avanzar y conflicto conservado comprobados en Edge; recorrido completo solo con teclado aprobado. |
| RF-015–017, RF-021–022 | Confirmación, total del servidor y errores públicos comprobados por HTTP; carrera sin reserva parcial. Resumen previo (USD 19,00) y estados del recorrido comprobados en Edge, no todos los errores posibles. |
| RF-023–027, RN-001–006 | Compras digital/caja simuladas comprobadas por HTTP; fallo sin clave, reserva, ocupación ni cambio de revisión. Repetición segura y validación comprobadas; controles de éxito/fallo digital y caja y reenvío tras respuesta perdida comprobados en Edge. |
| RNF-001, RNF-009 | Consultas acotadas al catálogo/detalle y reutilización del catálogo para filtros; evaluar fluidez, sin inventar umbrales ni afirmar rendimiento medido. |
| RNF-002–003, RNF-010 | Revisión acotada en Edge de escritorio/móvil/texto ampliado y estados; recorrido completo solo con teclado aprobado. Matriz de navegadores/versiones no acordada; sin evaluación WCAG, lector de pantalla ni garantía de compatibilidad general. |
| RNF-004 | Solo datos ficticios. Se probaron 19 cuerpos inválidos (400, estado intacto), identificadores tipo SQL (404) y precedencia de errores. Son sondas finitas, no auditoría de seguridad ni garantía para despliegue público. |
| RNF-005–007 | Carrera A/B por HTTP: 201/409, exactamente una confirmación, dos asientos ocupados y un incremento de revisión, sin parcial. SSE inicial/actualización/reconexión/aborto aprobado en pruebas públicas; actualizaciones entre A/B y reconexión automática tras abrir SSE sin conexión comprobadas en Edge, conservando intención y recibiendo la instantánea actualizada. Sin cifra de carga ni SLO. |
| RNF-008 | Separar UI, HTTP y persistencia; contrato común sin dependencias. Un proceso y SQLite local no demuestran escalabilidad. |

La medición final a 375 px con fuente raíz de 32 px confirmó que «Tu lugar» y «Pago de prueba» no parten palabras ni provocan desbordamiento de página. El lint final terminó con salida 0, sin errores y con 15 advertencias en scripts privados de QA. Se corrigió un intento previo que recorría perfiles generados; las reglas de la aplicación y pruebas permanecen activas y sus guardas fueron verificadas independientemente.

La repetición segura se comprobó también con UUID en mayúsculas y asientos reordenados. Estas pruebas acotan la evidencia a los casos ejecutados; no prueban escala, todos los navegadores ni cumplimiento completo de RNF. **El seguimiento aprobó el recorrido completo solo con teclado y la reconexión automática de una nueva suscripción SSE fallida sin conexión.** La emulación offline no cortó el flujo previamente abierto: ese primer intento no acredita una caída física de red; se cambió a abrir una conexión estando offline y restaurarla. Permanecen sin especificar tiempos máximos, perfil/volumen de carga y umbrales cuantitativos. No se renumeran requisitos ni se crean RF-019/RF-020.
