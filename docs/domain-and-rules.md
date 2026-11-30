# Modelo de Dominio, Reglas de Negocio y Máquinas de Estado — CinemaSeat

**Propósito:** Eliminar toda ambigüedad terminológica y centralizar las reglas de negocio (`RN-001`..`RN-020`), los ciclos de vida, las tablas de decisión y los parámetros confirmados que sustentan los requisitos en [RF.md](RF.md), [RNF.md](RNF.md), [user-stories-and-use-cases.md](user-stories-and-use-cases.md) y las especificaciones TDD en [specs/](specs/00-tdd-strategy-and-contracts.md).

---

## 1. Glosario inequívoco del dominio

| Término | Definición exacta en CinemaSeat |
| --- | --- |
| **Película (`Movie`)** | Obra cinematográfica disponible en cartelera con identificador único, título, sinopsis, género(s), duración en minutos, clasificación por edad, formato(s) disponibles (`RN-018`), recurso visual de póster y estado de publicación (`ACTIVA` / `INACTIVA`). |
| **Sala (`Auditorium`)** | Espacio físico con identificador único, nombre, formato principal (`2D`, `3D`, `IMAX`), número de filas, número de columnas y catálogo fijo de asientos con su categoría (`ESTANDAR`, `PREFERENCIAL`, `VIP`) y recargo en centavos de `USD`. |
| **Función (`Showtime`)** | Proyección programada de una película en una sala concreta en una fecha y hora de inicio (almacenada en epoch UTC y presentada/filtrada por día en `America/Guayaquil`, `RN-016`), con precio base en centavos de `USD`, formato y estado (`DISPONIBLE`, `AGOTADA`, `FINALIZADA`, `CANCELADA`). |
| **Asiento de función (`ShowtimeSeat`)** | Instancia reservable de un asiento de sala para una función específica. Su estado efectivo depende de si existe una compra confirmada o una retención temporal vigente (`now < expires_at`). |
| **Sesión de cliente (`ClientSession`)** | Identificador técnico opaco y criptográficamente aleatorio emitido por el servidor para distinguir a cada usuario concurrente sin requerir registro ni inicio de sesión. |
| **Retención temporal (`SeatHold`)** | Bloqueo exclusivo y temporal de `1` a `8` asientos de una función a favor de una `ClientSession` hasta una marca exacta `expires_at` calculada con el reloj del servidor (`RN-008`). |
| **Reserva / Orden (`Booking`)** | Entidad que agrupa la función, los asientos seleccionados, el desglose de importes en centavos de `USD`, la modalidad de pago elegida y el estado del proceso de compra hasta su confirmación, expiración o cancelación. |
| **Compra confirmada** | Reserva que completó válidamente el proceso de pago simulado, recibió un código único de confirmación (`RN-019`) y consolidó de forma atómica sus asientos en estado permanente `OCUPADO`. |
| **Reloj del servidor (`ServerClock`)** | Única fuente de verdad temporal (milisegundos epoch UTC). Toda comparación de expiración o inicio de función se ejecuta en el servidor; en pruebas TDD es inyectable para verificar bordes temporales de forma determinista. |

---

## 2. Registro centralizado de reglas de negocio (`RN-001` a `RN-020`)

Se conservan los identificadores `RN-001` a `RN-014` y se incorporan `RN-015` a `RN-020` para separar formalmente la moneda, la zona horaria, la normalización de búsqueda en español, los catálogos cerrados, el formato de comprobante y el catálogo de recuperación ante errores.

| ID | Regla de negocio | Origen / Trazabilidad |
| --- | --- | --- |
| **RN-001** | **Vigencia de función:** Solo se habilita crear retenciones o confirmar reservas sobre funciones en estado `DISPONIBLE` cuya hora de inicio sea posterior al instante actual del servidor (`starts_at > now`). | Base `RN-001`, `PRD §2.5` |
| **RN-002** | **Elegibilidad de asiento:** Únicamente los asientos en estado efectivo `DISPONIBLE` (sin confirmación previa y sin retención vigente de otra sesión) son elegibles para selección y retención. | Base `RN-002`, `EP-02` |
| **RN-003** | **Límites de selección por reserva:** Una sesión selecciona entre `1` y `8` asientos (`MAX_SEATS_PER_RESERVATION = 8`) pertenecientes a la misma sala y función, sin códigos duplicados. No se admiten retenciones con `0` asientos ni asientos mezclados de distintas funciones. | Base `RN-003`, `DP-03` confirmada |
| **RN-004** | **Consolidación permanente exclusiva:** Un asiento pasa a estado permanente `OCUPADO` única y exclusivamente dentro de la transacción atómica que confirma la reserva; antes de ese punto solo puede estar `DISPONIBLE` o `RETENIDO`. | Base `RN-004`, `EP-02` |
| **RN-005** | **Cálculo determinista de precios en servidor:** El importe total de una reserva es la suma exacta (en centavos enteros de `USD`, sin aritmética de punto flotante) del precio unitario de cada asiento seleccionado, donde `precio_unitario = precio_base_funcion + recargo_categoria_asiento + recargo_formato_funcion`. El servidor recalcula siempre cada importe e ignora cualquier monto provisto por el cliente. | Base `RN-005` |
| **RN-006** | **Validez de compra y política `EN_CAJA`:** Una compra es válida y emite código de confirmación únicamente cuando la simulación de pago concluye con resultado aceptado para la modalidad elegida (`APPROVE` en `DIGITAL` → `CONFIRMADA`; `ISSUE_BOX_OFFICE` en `EN_CAJA` → `CONFIRMADA_EN_CAJA`) mientras la retención y la función siguen vigentes (`now < expires_at` y `starts_at > now`). En la POC, `CONFIRMADA_EN_CAJA` ocupa definitivamente los asientos. | Base `RN-006`, `DP-05` confirmada |
| **RN-007** | **Exclusividad de retención:** En un mismo instante `now`, un par `(showtime_id, seat_id)` pertenece como máximo a **una** retención temporal activa (`now < expires_at`) o a **una** reserva confirmada (`OCUPADO`). | `EP-02` |
| **RN-008** | **Expiración determinista con tope de inicio de función:** Toda retención temporal vence en `expires_at = min(created_at + 300 s, starts_at)` (`HOLD_TTL_SECONDS = 300`). Cuando `now >= expires_at`, la retención pasa a `EXPIRADA` automáticamente en la siguiente lectura o escritura del servidor, liberando todos sus asientos sin depender de acciones del cliente. | `EP-01`, `DP-01` y política de borde confirmadas |
| **RN-009** | **No renovación de TTL:** Consultar la función, recargar el navegador, navegar entre etapas del flujo o modificar los asientos de una retención vigente conserva inalterado el `expires_at` original (`HOLD_MODIFY_EXTENDS_TTL = false`). | `EP-01`, `DP-02` confirmada |
| **RN-010** | **Propiedad exclusiva de sesión:** Únicamente la `ClientSession` propietaria de una retención o comprobante tiene autorización para consultarlo, modificarlo, cancelarlo o confirmarlo. | `EP-02`, `PRD §2.5` |
| **RN-011** | **Unicidad de retención activa y cancelación al vaciar selección:** Cada sesión mantiene a lo sumo una retención activa a la vez. Cancelar explícitamente la retención, deseleccionar el último asiento retenido en la interfaz o iniciar una nueva retención en otra función marca la retención previa como `CANCELADA` y libera de inmediato todos sus asientos. | `EP-01`, política de borde confirmada |
| **RN-012** | **Idempotencia estricta de confirmación:** Cada intento de confirmación requiere una clave única (`Idempotency-Key`). Si una confirmación exitosa se reintenta por la misma sesión sobre la misma reserva con idéntica clave y resultado simulado, el servidor devuelve el mismo comprobante sin duplicar la reserva. Reutilizar la misma clave sobre otra reserva o con parámetros distintos tras un resultado previo se rechaza como conflicto de idempotencia. | `EP-02` |
| **RN-013** | **Atomicidad todo-o-nada por lote:** Al crear, modificar o confirmar una reserva de múltiples asientos, la operación es indivisible: si al menos un asiento no es elegible o falla la persistencia, ningún asiento cambia de estado y se informa la lista exacta de asientos en conflicto. | `EP-01`, `EP-02` |
| **RN-014** | **Paginación y ordenamiento determinista del catálogo:** Toda consulta al catálogo de películas exige `page >= 1` y `1 <= pageSize <= 24` (por defecto `page = 1`, `pageSize = 12`), devolviendo únicamente películas en estado `ACTIVA` ordenadas de forma determinista por título normalizado ascendente e identificador ascendente. | `EP-03`, `DP-04` confirmada |
| **RN-015** | **Moneda oficial y formato monetario:** Todos los precios y totales se expresan en dólares estadounidenses (`ISO 4217: USD`), almacenados como enteros en centavos (`>= 0`) y presentados en la interfaz con símbolo `$` y exactamente dos decimales (p. ej. `$12.50`). | Decisión confirmada del producto |
| **RN-016** | **Zona horaria operativa del cine:** La zona horaria oficial del cine es `America/Guayaquil` (`UTC-5`, Ecuador). Las fechas de calendario (`YYYY-MM-DD`), los filtros por día y los horarios mostrados al usuario se calculan en `America/Guayaquil`, mientras el registro interno y comprobantes almacenan además la marca exacta en ISO-8601 UTC. | Decisión confirmada del producto |
| **RN-017** | **Normalización de búsqueda en español:** El parámetro de búsqueda `q` recorta espacios externos, admite una longitud máxima de `100` caracteres (cadena vacía o de solo espacios equivale a sin filtro), trata comodines y comillas como literales y compara de forma insensible a mayúsculas/minúsculas y a tildes/diacríticos en español (plegado Unicode NFD, p. ej. `accion` coincide con `Acción`, `corcega` coincide con `Córcega`, `nino` coincide con `Niño`). | Decisión confirmada del producto |
| **RN-018** | **Catálogos cerrados de formatos y categorías:** Los formatos de proyección admitidos son exactamente `2D`, `3D` e `IMAX`. Las categorías de asiento admitidas son exactamente `ESTANDAR`, `PREFERENCIAL` y `VIP`. | `PRD §2.2`, glosario del dominio |
| **RN-019** | **Formato único de código de confirmación:** Todo código de confirmación emitido cumple la expresión regular `^CS-[A-Z2-9]{8}$` (excluye caracteres ambiguos `0`, `O`, `1`, `I`) y es único en todo el sistema. | `CAP-04`, `TC-BOOK-003` |
| **RN-020** | **Catálogo de recuperación ante errores en interfaz:** Todo error de negocio, servicio o red presentado al usuario incluye un mensaje comprensible sin detalles internos y una acción concreta de recuperación según la tabla §4.4. | `CAP-04`, criterio de manejo de excepciones |

---

## 3. Máquinas de estado (Tablas de transición)

### 3.1 Ciclo de vida de un asiento por función (`ShowtimeSeat`)

| Estado actual | Evento / Disparador | Guarda (Condición) | Estado siguiente | Efecto observable |
| --- | --- | --- | --- | --- |
| `DISPONIBLE` | Sesión A solicita retener asiento | Función `DISPONIBLE` (`starts_at > now`) ∧ asiento sin hold vigente ni confirmación (`RN-001`, `RN-002`, `RN-007`) | `RETENIDO` (propietario = A) | Se crea retención con `expires_at = min(now + 300 s, starts_at)`; A lo visualiza `SELECCIONADO`; B lo visualiza `BLOQUEADO_TEMPORAL`. |
| `RETENIDO` (A) | Sesión A deselecciona asiento, cancela flujo o retiene en otra función | `now < expires_at` ∧ sesión == A (`RN-010`, `RN-011`) | `DISPONIBLE` | Liberación inmediata; disponible para cualquier sesión. |
| `RETENIDO` (A) | Reloj del servidor alcanza o supera `expires_at` | Sin confirmación completada (`RN-008`) | `DISPONIBLE` | En la siguiente lectura o escritura la retención pasa a `EXPIRADA` y el asiento vuelve a `DISPONIBLE`. |
| `RETENIDO` (A) | Sesión B solicita retener el asiento | `now < expires_at` (`RN-007`) | `RETENIDO` (A) *(sin cambio)* | Rechazo por conflicto indicando los asientos en conflicto; estado de A intacto. |
| `RETENIDO` (A) | Sesión A confirma compra válida (`DIGITAL` aprobada o `EN_CAJA` emitida) | `now < expires_at` ∧ `starts_at > now` ∧ sesión == A (`RN-001`, `RN-004`, `RN-006`) | `OCUPADO` | Asiento consolidado permanentemente en `OCUPADO` con código de confirmación (`RN-019`). |
| `RETENIDO` (A) | Pago simulado `DIGITAL` devuelve `DECLINE` o `ERROR` | `now < expires_at` ∧ sesión == A (`RN-006`) | `RETENIDO` (A) *(sin cambio)* | No se confirma; A conserva el bloqueo y puede reintentar o cambiar modalidad hasta `expires_at`. |
| `RETENIDO` (A) | Sesión A intenta confirmar tras expiración (`now >= expires_at`) | `now >= expires_at` (`RN-008`) | `DISPONIBLE` *(o propietario vigente)* | Confirmación rechazada como `HOLD_EXPIRED`; requiere nueva selección. |
| `OCUPADO` | Cualquier sesión intenta retener o confirmar | Siempre (`RN-002`, `RN-004`) | `OCUPADO` *(terminal)* | Rechazo por conflicto (`SEAT_UNAVAILABLE`). |

> **Nota de presentación (`RF-010`):** Sobre los 3 estados persistidos (`DISPONIBLE`, `RETENIDO`, `OCUPADO`), la interfaz distingue **4 estados** para el usuario actual: `DISPONIBLE`, `SELECCIONADO` (retenido por la sesión actual), `BLOQUEADO_TEMPORAL` (retenido por otra sesión) y `OCUPADO`.

### 3.2 Ciclo de vida de una reserva / orden (`Booking`)

| Estado actual | Evento | Guarda | Estado siguiente | Regla aplicada |
| --- | --- | --- | --- | --- |
| *(Inexistente)* | Creación de retención | Todos los asientos `DISPONIBLE` ∧ `1 <= count <= 8` ∧ `starts_at > now` | `RETENIDA` | `RN-001`, `RN-002`, `RN-003`, `RN-008`, `RN-013` |
| `RETENIDA` | Modificación de asientos por propietaria | `now < expires_at` ∧ nuevos asientos `DISPONIBLE` ∧ `1 <= count <= 8` | `RETENIDA` (`expires_at` intacto) | `RN-003`, `RN-009`, `RN-010`, `RN-013` |
| `RETENIDA` | Selección de modalidad de pago (`DIGITAL` / `EN_CAJA`) | `now < expires_at` ∧ sesión propietaria | `RETENIDA` (modalidad actualizada) | `RN-010` |
| `RETENIDA` | Cancelación explícita, deselección del último asiento en UI o nueva retención en otra función | Sesión propietaria ∧ estado `RETENIDA` | `CANCELADA` *(terminal)* | `RN-011` |
| `RETENIDA` | Expiración del plazo (`now >= expires_at`) | Sin confirmación previa | `EXPIRADA` *(terminal)* | `RN-008` |
| `RETENIDA` | Pago `DIGITAL` simulado `APPROVE` | `now < expires_at` ∧ `starts_at > now` ∧ propietaria ∧ modalidad `DIGITAL` | `CONFIRMADA` *(terminal)* | `RN-001`, `RN-004`, `RN-006`, `RN-012`, `RN-019` |
| `RETENIDA` | Pago `EN_CAJA` simulado `ISSUE_BOX_OFFICE` | `now < expires_at` ∧ `starts_at > now` ∧ propietaria ∧ modalidad `EN_CAJA` | `CONFIRMADA_EN_CAJA` *(terminal en POC)* | `RN-001`, `RN-004`, `RN-006`, `RN-012`, `RN-019` |
| `RETENIDA` | Pago `DIGITAL` simulado `DECLINE` o `ERROR` | `now < expires_at` ∧ propietaria | `RETENIDA` (intento registrado) | `RN-006` |
| `CONFIRMADA` / `CONFIRMADA_EN_CAJA` | Reintento de confirmación con idéntica `Idempotency-Key` | Misma sesión, misma reserva e idénticos parámetros | Sin cambio (devuelve comprobante original) | `RN-012` |
| `CANCELADA` | Cualquier operación de consulta de checkout, modificación o confirmación | Siempre | `CANCELADA` *(terminal)* | Rechazo `HOLD_CANCELLED` (`RN-011`, `RN-020`) |

---

## 4. Tablas de decisión

### 4.1 Concurrencia sobre el mismo asiento (`EP-02`)

| Caso | Sesión A | Sesión B | Orden de serialización en servidor | Resultado Sesión A | Resultado Sesión B | Estado final |
| --- | --- | --- | --- | --- | --- | --- |
| **C1** | Retiene `F7` | Retiene `F7` | A primero, B después | Retención creada | Conflicto (`SEAT_UNAVAILABLE`, `["F7"]`) | `F7 = RETENIDO (A)` |
| **C2** | Retiene `F7` | Retiene `F7` | B primero, A después | Conflicto (`SEAT_UNAVAILABLE`, `["F7"]`) | Retención creada | `F7 = RETENIDO (B)` |
| **C3** | Retiene `[F7, F8]` | Retiene `[F8, F9]` | A primero, B después | Retención creada (`F7, F8`) | Conflicto (`["F8"]`; `F9` libre por `RN-013`) | `F7, F8 = RETENIDO (A)`, `F9 = DISPONIBLE` |
| **C4** | Confirma hold expirado sobre `F7` | Retiene y confirma `F7` | B retiene tras `expires_at` de A; A confirma | Rechazo `HOLD_EXPIRED` | Confirmada (`OCUPADO`) | `F7 = OCUPADO (B)` |
| **C5** | Dos confirmaciones simultáneas de A con igual `Idempotency-Key` | — | Solicitud 1 primero, Solicitud 2 después | Ambas reciben el **mismo** comprobante (`RN-012`) | — | `F7 = OCUPADO (A)`, `1` sola reserva |
| **C6** | Confirma reserva 2 reutilizando `Idempotency-Key` de reserva 1 | — | Reserva 1 ya usó la clave | Rechazo `IDEMPOTENCY_KEY_CONFLICT` (`RN-012`) | — | Reserva 2 sin confirmar |

### 4.2 Abandono, expiración cercana al inicio y recuperación (`EP-01`)

| Caso | Acción del usuario A | Condición temporal | Acción posterior | Resultado esperado |
| --- | --- | --- | --- | --- |
| **A1** | Retiene `F7, F8`, avanza a pago, cierra pestaña | `now < expires_at` | A reabre la función en la misma sesión | Recupera `F7, F8` y contador `expires_at - now` sin reiniciar `expires_at` (`RN-009`). |
| **A2** | Retiene `F7, F8`, cierra pestaña | `now < expires_at` | B consulta sala e intenta retener `F7` | B ve `F7, F8` bloqueados y recibe conflicto (`SEAT_UNAVAILABLE`). |
| **A3** | Retiene `F7, F8`, cierra pestaña | `now >= expires_at` | B consulta sala y retiene `F7, F8` | `F7, F8` aparecen `DISPONIBLE`; B adquiere retención y puede confirmar. |
| **A4** | Retiene `F7, F8`, cierra pestaña | `now >= expires_at` | A regresa e intenta continuar / confirmar | Rechazo `HOLD_EXPIRED`; interfaz muestra aviso y permite seleccionar de nuevo. |
| **A5** | Retiene `F7, F8`, pulsa cancelar o deselecciona el último asiento | `now < expires_at` | B consulta sala de inmediato | `F7, F8` pasan a `DISPONIBLE` de inmediato; retención previa queda `CANCELADA`. |
| **A6** | Retiene `F7` faltando `120 s` para `starts_at` | `starts_at - now < 300 s` | El servidor calcula `expires_at` | `expires_at` se recorta exactamente a `starts_at` (`RN-008`); nunca permite confirmar tras `starts_at`. |

### 4.3 Modalidades y resultados de pago simulado

| Modalidad | Escenario simulado | Hold y función vigentes | Resultado | Estado reserva | Estado asientos | Comprobante |
| --- | --- | --- | --- | --- | --- | --- |
| `DIGITAL` | `APPROVE` | Sí | Aprobado | `CONFIRMADA` | `OCUPADO` | Emitido (`RN-019`) |
| `DIGITAL` | `DECLINE` | Sí | Rechazado (`PAYMENT_DECLINED`) | `RETENIDA` | `RETENIDO` | No emitido |
| `DIGITAL` | `ERROR` | Sí | Error simulado (`PAYMENT_SIMULATION_ERROR`) | `RETENIDA` | `RETENIDO` | No emitido |
| `EN_CAJA` | `ISSUE_BOX_OFFICE` | Sí | Emitido | `CONFIRMADA_EN_CAJA` | `OCUPADO` | Emitido (`RN-019`) |
| Cualquiera | Cualquiera | No (`now >= expires_at`) | Rechazado (`HOLD_EXPIRED`) | `EXPIRADA` | `DISPONIBLE` *(u otro propietario)* | No emitido |
| Cualquiera | Cualquiera | No (retención cancelada) | Rechazado (`HOLD_CANCELLED`) | `CANCELADA` | `DISPONIBLE` *(u otro propietario)* | No emitido |
| Cualquiera | Cualquiera | No (`starts_at <= now`) | Rechazado (`SHOWTIME_UNAVAILABLE`) | `EXPIRADA` | `DISPONIBLE` | No emitido |

### 4.4 Acciones de recuperación en interfaz por código de error (`RN-020`)

| Código de error | Situación | Acción de recuperación obligatoria en la interfaz |
| --- | --- | --- |
| `INVALID_PAGINATION` / `INVALID_CATALOG_FILTER` / `INVALID_DATE` | Parámetros inválidos de cartelera o fecha | Mostrar alerta con botón **«Restablecer filtros»** que reinicia a `page=1` sin filtros inválidos. |
| `MOVIE_NOT_FOUND` / `SHOWTIME_NOT_FOUND` / `HOLD_NOT_FOUND` / `BOOKING_NOT_FOUND` | Recurso inexistente o película inactiva | Mostrar aviso de recurso no disponible con enlace directo **«Volver a la cartelera»**. |
| `SHOWTIME_UNAVAILABLE` | Función agotada, cancelada o ya iniciada | Mostrar aviso de función no disponible con enlace **«Ver otras funciones»**. |
| `SEAT_UNAVAILABLE` | Conflicto de asiento por concurrencia (`EP-02`) | Refrescar el mapa de sala en `<= 1 s`, resaltar los asientos en conflicto y mostrar botón **«Elegir otros asientos»**. |
| `INVALID_SEAT_SELECTION` | Selección fuera de rango (`0` o `> 8` asientos) | Mostrar límite permitido (`1` a `8` asientos) sin perder los asientos válidos ya seleccionados. |
| `HOLD_EXPIRED` | Tiempo de retención agotado (`EP-01`) | Limpiar la selección vencida, informar vencimiento del plazo y ofrecer **«Volver a seleccionar asientos»**. |
| `HOLD_CANCELLED` | Retención cancelada manualmente o reemplazada desde otra pestaña | Informar que la retención fue cancelada/reemplazada y ofrecer **«Volver a la sala»** o **«Ir a cartelera»**. |
| `HOLD_FORBIDDEN` | Intento de acceso a retención o comprobante de otra sesión | Mostrar aviso de acceso no autorizado con enlace **«Volver a la cartelera»**. |
| `PAYMENT_METHOD_REQUIRED` / `INVALID_PAYMENT_METHOD` | Falta o invalidez de modalidad de pago | Enfocar el selector de modalidad (`DIGITAL` / `EN_CAJA`) para que el usuario elija una opción válida. |
| `PAYMENT_DECLINED` / `PAYMENT_SIMULATION_ERROR` | Fallo recuperable de pago simulado | Mantener la retención y el contador visibles y mostrar acciones **«Reintentar pago»** y **«Cambiar modalidad»**. |
| `BOOKING_ALREADY_CONFIRMED` | Intento de alterar reserva ya confirmada | Mostrar enlace **«Ver comprobante confirmado»**. |
| `IDEMPOTENCY_KEY_CONFLICT` | Clave de confirmación reutilizada con parámetros distintos | Regenerar clave de confirmación en cliente y habilitar **«Reintentar confirmación»**. |
| `DATABASE_UNAVAILABLE` / Error de red o timeout en cliente | Servicio no disponible o desconexión de red | Mostrar aviso de problema de conexión con botón **«Reintentar»** (conservando la misma `Idempotency-Key` si ocurrió durante confirmación). |

---

## 5. Parámetros de negocio confirmados

Todas las decisiones operativas han sido confirmadas como criterios oficiales de aceptación (manteniéndose configurables vía entorno para escenarios de prueba TDD):

| ID | Parámetro | Valor oficial confirmado | Requisitos vinculados |
| --- | --- | --- | --- |
| `DP-01` | `HOLD_TTL_SECONDS` | `300 s` (5 minutos), recortado a `starts_at` si falta menos (`RN-008`) | `RF-011`, `RF-014`, `RF-036`, `RF-056`, `RC-008` |
| `DP-02` | `HOLD_MODIFY_EXTENDS_TTL` | `false` (conserva `expires_at` original, `RN-009`) | `RF-012` |
| `DP-03` | `MAX_SEATS_PER_RESERVATION` | `8` asientos por reserva (`RN-003`) | `RF-011`, `RF-034` |
| `DP-04` | `DEFAULT_PAGE_SIZE` / `MAX_PAGE_SIZE` | `12` por defecto / `24` máximo (`RN-014`) | `RF-001`, `RF-028`, `RC-002`, `RC-021`, `RC-022` |
| `DP-05` | `BOX_OFFICE_POLICY` | `CONFIRMADA_EN_CAJA` ocupa definitivamente los asientos al emitir comprobante (`RN-006`) | `RF-024`, `RF-027` |
| `DP-06` | `AVAILABILITY_SYNC_INTERVAL_MS` | `5000 ms` (polling periódico + refresco inmediato en foco, mutación y conflicto) | `RF-013`, `RC-009`, `RC-023` |
| `DP-07` | Umbrales de rendimiento `EP-03` y API | API catálogo p95 `< 150 ms`, búsqueda filtrada p95 `< 200 ms`, payload `<= 32 KiB`, render `< 500 ms`, sala/reserva p95 `< 250 ms` | `RC-001`, `RC-002`, `RC-003`, `RC-004`, `RC-020`, `RC-021`, `RC-022` |
| `DP-08` | `CONCURRENCY_TARGET_SESSIONS` | `50` sesiones concurrentes mixtas (`20` en contención directa del mismo asiento) | `RC-005`, `RC-006`, `RC-024`, `RC-025`, `RC-026` |
| `DP-09` | `CINEMASEAT_CURRENCY` / `CINEMASEAT_TIMEZONE` | `USD` (`$`, 2 decimales, `RN-015`) y `America/Guayaquil` (`UTC-5`, `RN-016`) | `RF-005`, `RF-009`, `RF-016`, `RF-021`, `RF-054`, `RF-060` |
| `DP-10` | Políticas de casos borde | Recorte `min(now + 300 s, starts_at)`, cancelación al quitar último asiento en UI y búsqueda insensible a tildes/mayúsculas en español (`RN-008`, `RN-011`, `RN-017`) | `RF-003`, `RF-052`, `RF-056` |
