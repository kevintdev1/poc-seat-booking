# Historias de Usuario (INVEST) y Casos de Uso Estructurados — CinemaSeat

**Propósito:** Proveer las representaciones complementarias exigidas por ISO/IEC/IEEE 29148 según el propósito del lector:
1. **Historias de Usuario (`HU-01`..`HU-08`):** orientadas a planificación ágil y entrega incremental de valor, evaluadas bajo criterios **INVEST** (*Independent, Negotiable, Valuable, Estimable, Small, Testable*).
2. **Casos de Uso estructurados (`CU-01`..`CU-05`):** orientados a comprender la interacción paso a paso entre actor y sistema, con precondiciones, garantías de éxito, garantías mínimas, flujo principal, flujos alternos y excepciones.

Los criterios de aceptación ejecutables en formato `Dado / Cuando / Entonces` (BDD) se encuentran trazados en [RF.md](RF.md) y en `docs/specs/01..04`.

---

## 1. Historias de Usuario (`HU-01`..`HU-08`)

| ID | Capacidad | Historia de Usuario (`Como / Quiero / Para`) | Requisitos trazados (`RF` / `RC` / `RN`) | Validación INVEST |
| --- | --- | --- | --- | --- |
| **HU-01** | `CAP-01` / `EP-03` | **Como** cliente del cine, **quiero** navegar una cartelera paginada de películas activas, **para** explorar el catálogo rápidamente incluso cuando existan cientos o miles de títulos sin sobrecargar mi navegador. | `RF-001`, `RF-028`, `RF-029`, `RF-045`, `RC-001`, `RC-002`, `RC-003`, `RC-021`, `RC-022`, `RN-014` | Independiente, acotada a 1 slice, estimable y comprobable con datasets de `10` a `1.000` películas. |
| **HU-02** | `CAP-01` | **Como** cliente del cine, **quiero** buscar películas por título (sin preocuparme por mayúsculas ni tildes) y combinar filtros de género y formato, **para** encontrar exactamente la película que deseo ver en pocos segundos. | `RF-003`, `RF-031`, `RF-047`, `RF-053`, `RC-020`, `RN-017`, `RN-018` | Independiente sobre el catálogo paginado, valor claro y verificable con acentos y conjunción `AND`. |
| **HU-03** | `CAP-01` | **Como** cliente del cine, **quiero** ver el detalle completo de una película y consultar sus funciones futuras filtradas por día en horario de Guayaquil con precios en `USD`, **para** elegir un horario disponible acorde a mi agenda. | `RF-002`, `RF-004`, `RF-005`, `RF-006`, `RF-007`, `RF-008`, `RF-030`, `RF-044`, `RF-046`, `RF-054`, `RF-055`, `RF-060`, `RN-001`, `RN-015`, `RN-016` | Entregable por separado tras cartelera; reglas de zona horaria y exclusión de funciones pasadas/canceladas 100 % verificables. |
| **HU-04** | `CAP-02` | **Como** cliente del cine, **quiero** visualizar el mapa bidimensional de la sala con filas, columnas, ubicación de pantalla, categorías, precios en `USD` y estado diferenciado de cada asiento, **para** escoger los lugares más convenientes con información veraz y accesible. | `RF-009`, `RF-010`, `RF-048`, `RF-032`, `RF-060`, `RC-010`, `RC-011`, `RC-012`, `RC-029`, `RN-002`, `RN-018` | Pequeña y enfocada en visualización y accesibilidad (WCAG 2.1 AA + área táctil móvil). |
| **HU-05** | `CAP-03` / `EP-02` | **Como** cliente del cine, **quiero** seleccionar y modificar entre `1` y `8` asientos con bloqueo temporal exclusivo y ver cambios de otros compradores en tiempo casi real, **para** evitar que otra persona compre mis mismos lugares mientras decido mi compra. | `RF-011`, `RF-012`, `RF-013`, `RF-014`, `RF-033`, `RF-034`, `RF-039`, `RF-049`, `RF-056`, `RC-005`, `RC-007`, `RC-009`, `RC-023`, `RN-003`, `RN-007`, `RN-009`, `RN-010`, `RN-013` | Verificable de forma determinista con 2 a 20 sesiones concurrentes (`0 %` doble reserva). |
| **HU-06** | `CAP-03` / `EP-01` | **Como** cliente del cine, **quiero** recuperar mi selección si recargo la página dentro del tiempo vigente y que mis asientos se liberen automáticamente si cancelo o abandono el proceso, **para** no perder mi avance accidentalmente ni bloquear la sala para otros clientes. | `RF-018`, `RF-035`, `RF-036`, `RF-037`, `RF-038`, `RF-052`, `RF-057`, `RC-008`, `RN-008`, `RN-009`, `RN-011` | Verificable con reloj inyectable en bordes exactos (`expires_at - 1 ms` vs `expires_at`). |
| **HU-07** | `CAP-04` | **Como** cliente del cine, **quiero** revisar el resumen detallado con el total en `USD`, elegir pago simulado digital o en caja y obtener un comprobante único e inmutable al confirmar, **para** completar mi compra con certeza del monto y respaldo de mis asientos. | `RF-015`, `RF-016`, `RF-017`, `RF-021`, `RF-023`, `RF-024`, `RF-025`, `RF-026`, `RF-027`, `RF-040`, `RF-050`, `RF-051`, `RF-060`, `RN-004`, `RN-005`, `RN-006`, `RN-015`, `RN-019` | Valor de negocio final; comprobable en flujo completo con `DIGITAL` y `EN_CAJA`. |
| **HU-08** | `CAP-04` | **Como** cliente del cine, **quiero** recibir mensajes comprensibles con acciones concretas de recuperación si falla el pago simulado, expira mi reserva o se corta mi conexión a internet sin generar cobros duplicados, **para** resolver el problema sin quedar atrapado ni perder mis lugares innecesariamente. | `RF-022`, `RF-041`, `RF-042`, `RF-043`, `RF-058`, `RF-059`, `RC-015`, `RC-028`, `RC-029`, `RN-012`, `RN-020` | Verificable con simulación de `DECLINE`, `ERROR`, expiración, reintentos idempotentes y corte de red. |

---

## 2. Casos de Uso Estructurados (`CU-01`..`CU-05`)

### CU-01 — Explorar, buscar y filtrar la cartelera paginada
- **Actor principal:** Usuario (Cliente del cine).
- **Precondiciones:** El catálogo contiene películas precargadas (`10`, `100`, `500` o `1.000` películas activas) y el servicio de persistencia está operativo.
- **Garantías de éxito (Postcondiciones):** El usuario visualiza a lo sumo `pageSize` películas activas ordenadas determinísticamente según los criterios elegidos y puede navegar hacia el detalle de cualquiera de ellas.
- **Garantía mínima:** Ningún parámetro inválido o malicioso expone el catálogo completo ni provoca fallos internos del servidor.
- **Flujo principal:**
  1. El usuario abre la vista principal de cartelera (`/`).
  2. El sistema carga la página `1` con `12` películas activas ordenadas por título normalizado e identificador, mostrando controles de paginación y filtros (`RF-001`, `RC-001`, `RC-003`, `RC-022`).
  3. El usuario escribe un término de búsqueda en español (p. ej. `"accion"`) y opcionalmente selecciona un género y/o formato (`2D`, `3D`, `IMAX`).
  4. El sistema reinicia la paginación a `page = 1`, aplica normalización sin tildes/mayúsculas y conjunción lógica `AND` en el servidor, y muestra únicamente las coincidencias paginadas (`RF-003`, `RF-031`, `RF-047`).
  5. El usuario navega a otra página o selecciona una película para ver su detalle (`RF-004`).
- **Flujos alternos y excepciones:**
  - **E1 (Sin resultados o página fuera de rango):** El servidor devuelve lista vacía y total exacto (`RF-029`); la interfaz muestra estado vacío y botón «Limpiar filtros» (`RF-045`).
  - **E2 (Paginación o filtro inválido):** El servidor rechaza la petición (`RF-028`, `RF-053`) y la interfaz muestra alerta con acción «Restablecer filtros» (`RF-022`, `RN-020`).
  - **E3 (Base de datos no disponible):** El sistema muestra aviso de indisponibilidad sin detalles internos con opción «Reintentar» (`RF-022`, `RC-015`).

---

### CU-02 — Consultar detalle de película y seleccionar función
- **Actor principal:** Usuario (Cliente del cine).
- **Precondiciones:** Existe al menos una película `ACTIVA` con funciones programadas.
- **Garantías de éxito:** El usuario revisa la ficha completa de la película, filtra horarios por fecha en `America/Guayaquil` y abre el mapa de sala de una función `DISPONIBLE` y futura.
- **Garantía mínima:** No se permite iniciar selección de asientos sobre películas inactivas ni sobre funciones pasadas, canceladas, finalizadas o agotadas.
- **Flujo principal:**
  1. El usuario selecciona una película desde la cartelera (`RF-004`).
  2. El sistema presenta título, sinopsis, género(s), duración, clasificación, formatos disponibles y póster o marcador alternativo con el título (`RF-002`).
  3. El sistema consulta y muestra las funciones futuras (`starts_at > now`) en estado `DISPONIBLE` o `AGOTADA`, ordenadas por hora de inicio ascendente en zona horaria `America/Guayaquil`, con precio base en `USD` y asientos disponibles (`RF-005`, `RF-060`).
  4. Opcionalmente, el usuario filtra por una fecha calendario disponible (`RF-054`).
  5. El usuario elige una función en estado `DISPONIBLE` y el sistema abre la vista de sala mostrando datos de sala, horario y disponibilidad vigente (`RF-006`, `RF-007`).
- **Flujos alternos y excepciones:**
  - **E1 (Película inexistente o `INACTIVA`):** El sistema rechaza la consulta (`RF-030`) y presenta aviso con enlace «Volver a la cartelera» (`RF-046`).
  - **E2 (Fecha de filtro inválida):** El sistema rechaza la consulta (`RF-054`) y muestra acción de recuperación (`RF-022`).
  - **E3 (Función agotada, cancelada o ya iniciada):** El control aparece deshabilitado y cualquier intento directo es rechazado con `SHOWTIME_UNAVAILABLE` (`RF-044`).

---

### CU-03 — Seleccionar y gestionar retención temporal de asientos
- **Actor principal:** Usuario (Cliente del cine).
- **Precondiciones:** El usuario abrió una función `DISPONIBLE` con `starts_at > now` y el servidor asignó/recuperó una sesión técnica anónima (`RF-032`).
- **Garantías de éxito:** El usuario retiene exclusivamente de `1` a `8` asientos por hasta `300 s` (recortados a `starts_at`), ve el importe calculado en servidor en `USD` y el temporizador `MM:SS`, y puede avanzar al resumen de compra.
- **Garantía mínima:** Nunca se producen retenciones parciales ni bloqueos compartidos entre dos sesiones para un mismo asiento (`RN-007`, `RN-013`).
- **Flujo principal:**
  1. El sistema renderiza la matriz de filas y columnas con pantalla, leyenda de los `4` estados, categorías y precios en `USD` (`RF-009`, `RF-010`, `RF-060`).
  2. El usuario selecciona uno o más asientos en estado `DISPONIBLE` (entre `1` y `8`) (`RF-048`).
  3. El servidor valida disponibilidad y crea atómicamente la retención exclusiva con `expires_at = min(now + 300 s, starts_at)` y total en centavos de `USD` (`RF-011`, `RF-016`, `RF-056`).
  4. El sistema mantiene bloqueados los asientos frente a otras sesiones (`RF-014`), muestra el temporizador decreciente `MM:SS` (`RF-049`) y sincroniza cambios de otras sesiones cada `5000 ms` (`RF-013`, `RC-009`).
  5. El usuario avanza a la etapa de resumen y pago (`RF-015`).
- **Flujos alternos y excepciones:**
  - **A1 (Modificar selección vigente):** El usuario agrega o quita asientos conservando el `expires_at` original (`RF-012`, `RN-009`).
  - **A2 (Deseleccionar último asiento o cancelar):** El sistema cancela la retención y libera los asientos de inmediato (`RF-035`, `RF-052`).
  - **A3 (Navegar o recargar antes del vencimiento):** El sistema recupera el mismo `holdId`, asientos y `expires_at` original (`RF-018`, `RF-037`).
  - **E1 (Conflicto concurrente `EP-02`):** Otro usuario ganó al menos un asiento; el servidor revierte todo el lote, devuelve la lista en conflicto (`RF-033`), la UI refresca la sala en `<= 1 s` (`RC-023`) y ofrece elegir otros asientos (`RF-022`).
  - **E2 (Exceso de `8` asientos o selección inválida):** El sistema rechaza la selección conservando el estado válido previo (`RF-034`, `RN-020`).
  - **E3 (Fallo temporal de red en sincronización):** La interfaz continúa operativa sin excepciones y reanuda el refresco en el siguiente ciclo (`RC-028`, `RF-059`).

---

### CU-04 — Ejecutar pago simulado y confirmar reserva
- **Actor principal:** Usuario (Cliente del cine).
- **Precondiciones:** Existe una retención vigente (`now < expires_at`) sobre una función vigente (`starts_at > now`) perteneciente a la sesión actual.
- **Garantías de éxito:** La reserva transiciona atómicamente a `CONFIRMADA` (`DIGITAL`) o `CONFIRMADA_EN_CAJA` (`EN_CAJA`), todos sus asientos pasan permanentemente a `OCUPADO` y se emite un comprobante inmutable con código `^CS-[A-Z2-9]{8}$`.
- **Garantía mínima:** Ningún asiento pasa a `OCUPADO` si el pago simulado falla, si la retención expiró/fue cancelada o si ocurre un fallo a mitad de transacción (`RN-004`, `RN-006`, `RN-013`).
- **Flujo principal:**
  1. El sistema valida vigencia de la retención y presenta el resumen completo con precios en `USD`, fecha/hora en `America/Guayaquil` y contador `MM:SS` (`RF-015`, `RF-017`, `RF-049`, `RF-060`).
  2. El sistema muestra las modalidades de pago simulado (`DIGITAL` y `EN_CAJA`) indicando que no se solicitan tarjetas reales (`RF-023`).
  3. El usuario elige `DIGITAL` o `EN_CAJA`; el servidor persiste la modalidad (`RF-024`).
  4. El usuario confirma la compra; el cliente deshabilita el botón mientras la solicitud está en curso (`RC-029`, `RF-059`) y envía una `Idempotency-Key`.
  5. El servidor ejecuta la simulación local (`RF-025`, `RES-006`), confirma atómicamente reserva y asientos (`RF-027`), emite el comprobante único (`RF-021`) y registra el evento en log JSON (`RC-019`).
  6. La interfaz navega a la pantalla de comprobante inmutable (`RF-026`, `RF-040`).
- **Flujos alternos y excepciones:**
  - **A1 (Reintento idempotente por corte de red):** El usuario reintenta con la misma `Idempotency-Key`; si la confirmación ya se completó, el servidor devuelve el mismo comprobante sin duplicar la reserva (`RF-043`, `RF-059`).
  - **E1 (Sin modalidad seleccionada):** El servidor rechaza con `PAYMENT_METHOD_REQUIRED` (`RF-050`) y la UI enfoca el selector de modalidad (`RN-020`).
  - **E2 (Pago `DIGITAL` rechazado `DECLINE` o error simulado `ERROR`):** La reserva se conserva `RETENIDA` y los asientos siguen bloqueados hasta `expires_at`; la UI informa el resultado y permite reintentar o cambiar a `EN_CAJA` (`RF-026`, `RF-041`).
  - **E3 (Retención expirada o función iniciada al confirmar):** El servidor marca la retención `EXPIRADA`, no ocupa asientos y responde `HOLD_EXPIRED` / `SHOWTIME_UNAVAILABLE` (`RF-042`, `RF-056`).
  - **E4 (Retención cancelada desde otra pestaña):** El servidor responde `HOLD_CANCELLED` y la UI muestra aviso diferenciado con enlace a sala/cartelera (`RF-057`).
  - **E5 (Conflicto de `Idempotency-Key`):** Reutilizar una clave en otra reserva o con parámetros distintos responde `IDEMPOTENCY_KEY_CONFLICT` (`RF-058`).
  - **E6 (Intento de modificar reserva ya confirmada):** Rechazado con `BOOKING_ALREADY_CONFIRMED` (`RF-051`).

---

### CU-05 — Recuperación automática ante abandono (`EP-01`) y protección entre sesiones (`EP-02`)
- **Actores:** Sesión A (propietaria original), Sesión B (otro comprador concurrente), Reloj del servidor (`ServerClock`).
- **Precondiciones:** Sesión A creó una retención vigente sobre `[F7, F8]` y cerró la pestaña antes de confirmar.
- **Garantías de éxito:** Antes de `expires_at`, los asientos permanecen protegidos exclusivamente para A; al alcanzar `now >= expires_at`, quedan `DISPONIBLE` en `<= 1 s` sin intervención de A y disponibles para B.
- **Garantía mínima:** Sesión B nunca puede consultar, cancelar ni confirmar la retención de A (`RN-010`), y ningún asiento queda huérfano bloqueado tras `expires_at` (`RC-008`).
- **Flujo principal:**
  1. Mientras `now < expires_at`, si B consulta la sala, visualiza `F7, F8` como `BLOQUEADO_TEMPORAL` y cualquier intento de retención o de operar sobre `hold-A` es rechazado (`RF-014`, `RF-033`, `RF-039`).
  2. Al alcanzar `now >= expires_at`, la primera consulta de sala o intento de retención de B dispara la expiración atómica de `hold-A`, cambia su estado a `EXPIRADA`, libera `F7, F8` a `DISPONIBLE` y registra el evento en auditoría (`RF-036`, `RC-008`, `RC-019`).
  3. Sesión B retiene y confirma `F7, F8` normalmente (`RF-011`, `RF-027`).
  4. Si posteriormente A reabre su flujo abandonado, el sistema limpia su selección vencida, notifica la expiración y refleja el estado real actual de la sala (`RF-038`, `RF-042`).
