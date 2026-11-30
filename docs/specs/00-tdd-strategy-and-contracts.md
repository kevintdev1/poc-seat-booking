# Estrategia TDD, Contratos de API e Invariantes SQLite

**Propósito:** Proveer la especificación técnica exacta que materializa los requisitos independientes de implementación en [RF.md](../RF.md) y [RNF.md](../RNF.md) para aplicar **Test-Driven Development (Red → Green → Refactor)** sobre el stack acordado (`Next.js 16.4.6`, `React 19.3`, `TypeScript 5`, `Tailwind CSS 4.3.3`, `shadcn/ui + Radix`, `node:sqlite`, `Vitest`, `Playwright`, `Biome`, `pnpm`).

---

## 1. Metodología TDD y orden de ejecución

El desarrollo deberá seguir estrictamente el ciclo **Red → Green → Refactor** por cada slice vertical/módulo:

1. **Red:** Escribir los casos de prueba automatizados correspondientes a un subconjunto de requisitos (`RF-*`, `RC-*`, `RES-*`) tomando los escenarios exactos de `docs/specs/01` a `04` y verificar que fallan por la razón esperada.
2. **Green:** Implementar el código mínimo, limpio y tipado para que todas las pruebas del slice pasen sin romper las existentes.
3. **Refactor:** Eliminar duplicación, verificar `pnpm typecheck && pnpm lint && pnpm test` en verde y confirmar que no se introdujeron acoplamientos indebidos (`RC-033`) ni regresiones.

### 1.1 Pirámide de pruebas y herramientas

| Nivel | Ubicación | Runner | Qué verifica | Aislamiento |
| --- | --- | --- | --- | --- |
| **1. Dominio puro (Unit)** | `tests/unit/*.test.ts` | Vitest (Node 24) | Cálculo de precios en centavos `USD` (`RN-005`, `RN-015`), normalización Unicode sin tildes (`RN-017`), paginación (`RN-014`), fechas `America/Guayaquil` (`RN-016`), selección (`RN-003`), bordes de TTL recortado a `starts_at` (`RN-008`), códigos `^CS-[A-Z2-9]{8}$` (`RN-019`). | Sin disco ni red; reloj inyectable (`ServerClock`); cobertura de líneas `>= 85 %` (`RC-018`). |
| **2. Persistencia y concurrencia SQLite (Integration)** | `tests/integration/*.test.ts` | Vitest (Node 24 + `node:sqlite`) | Esquema DDL, índices, `UNIQUE`, `BEGIN IMMEDIATE`, `EP-01` (expiración con reloj inyectable), `EP-02` (contención concurrente e idempotencia), recuperación tras reinicio (`RC-027`), seed de `10/100/500/1000` películas. | Archivo SQLite temporal por prueba (para concurrencia y persistencia real). |
| **3. Contratos HTTP, Seguridad y Rendimiento (API/Perf)** | `tests/api/*.test.ts`, `tests/security/*.test.ts`, `tests/perf/*.test.ts` | Vitest + `fetch` sobre `next start` | Contratos Request/Response, códigos HTTP, cookies (`HttpOnly`, `SameSite=Lax`, `Max-Age`, `Secure` en HTTPS), `Cache-Control: no-store`, cabeceras de seguridad/CSRF (`RC-032`), SQLi (`RC-014`), benchmarks p95/RSS/disponibilidad (`RC-001`, `RC-002`, `RC-004`, `RC-020`, `RC-021`, `RC-024`, `RC-026`). | Base de datos temporal por suite mediante `CINEMASEAT_DATABASE_PATH`. |
| **4. E2E, Accesibilidad, Responsive y Escenarios (`EP-01`..`EP-03`)** | `tests/e2e/*.spec.ts` | Playwright (`chromium`, `firefox`, `webkit`) + `@axe-core/playwright` | Flujo completo, dos contextos concurrentes (`EP-02`), cierre/reapertura (`EP-01`), métricas con `10/100/500/1000` películas (`EP-03`), WCAG 2.1 AA (`RC-010`), teclado (`RC-011`), 5 viewports (`RC-012`), área táctil `>= 24×24 px` y doble clic (`RC-029`), cortes de red (`RC-028`, `RF-059`). | Instancia local de producción con BD sembrada limpia por escenario. |

### 1.2 Reloj inyectable y configuración confirmada

Para evitar `sleep` largos o pruebas frágiles en `EP-01`:
- Todo servicio de dominio y repositorio recibe un `clock: { now(): number }` (epoch UTC en milisegundos, por defecto `() => Date.now()`, definido en `src/shared/clock/server-clock.ts`).
- Los parámetros confirmados en [domain-and-rules.md §5](../domain-and-rules.md#5-parámetros-de-negocio-confirmados) se centralizan y validan con Zod en `src/shared/config/env.ts`, sobreescribibles mediante variables de entorno en pruebas:
  - `CINEMASEAT_DATABASE_PATH` (default `.data/cinemaseat.sqlite`)
  - `CINEMASEAT_HOLD_TTL_SECONDS` (default `300`)
  - `CINEMASEAT_HOLD_MODIFY_EXTENDS_TTL` (default `false`)
  - `CINEMASEAT_MAX_SEATS_PER_RESERVATION` (default `8`)
  - `CINEMASEAT_DEFAULT_PAGE_SIZE` (default `12`)
  - `CINEMASEAT_MAX_PAGE_SIZE` (default `24`)
  - `CINEMASEAT_AVAILABILITY_SYNC_INTERVAL_MS` (default `5000`)
  - `CINEMASEAT_SQLITE_BUSY_TIMEOUT_MS` (default `5000`)
  - `CINEMASEAT_CURRENCY` (default `USD`)
  - `CINEMASEAT_TIMEZONE` (default `America/Guayaquil`)
- **Nunca** se confía en la hora del navegador para validar expiración o inicio de función.

---

## 2. Invariantes de persistencia en SQLite (`node:sqlite`)

### 2.1 Pragmas y transacciones obligatorias

Al abrir la conexión en servidor (`src/db/sqlite.ts` con `import "server-only"`):
```sql
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
```
> Cada operación de escritura que modifique disponibilidad o estado de reserva (`POST /api/holds`, `PUT /api/holds/{id}/seats`, `DELETE /api/holds/{id}`, `POST /api/holds/{id}/confirm`) **deberá ejecutarse dentro de una transacción `BEGIN IMMEDIATE ... COMMIT` (con `ROLLBACK` en error)**.

### 2.2 Modelo relacional e invariantes verificables

| Tabla | Columnas clave | Restricciones e índices críticos | Requisitos cubiertos |
| --- | --- | --- | --- |
| `movies` | `id TEXT PK`, `title TEXT NOT NULL`, `title_normalized TEXT NOT NULL` (minúsculas + sin diacríticos NFD), `synopsis TEXT NOT NULL`, `genres_json TEXT NOT NULL`, `duration_minutes INTEGER NOT NULL`, `rating TEXT NOT NULL`, `formats_json TEXT NOT NULL`, `poster_url TEXT`, `status TEXT NOT NULL CHECK(status IN ('ACTIVA','INACTIVA'))` | `INDEX idx_movies_status_title (status, title_normalized, id)` para paginación determinista `EP-03` y búsqueda insensible a tildes (`RN-014`, `RN-017`). | `RF-001`..`RF-004`, `RF-028`..`RF-031`, `RF-053`, `RC-001`..`RC-003`, `RC-020`..`RC-022` |
| `auditoriums` | `id TEXT PK`, `name TEXT NOT NULL`, `default_format TEXT NOT NULL`, `rows_count INTEGER NOT NULL`, `cols_count INTEGER NOT NULL` | `CHECK(rows_count > 0 AND cols_count > 0)` | `RF-007`, `RF-009` |
| `seats` | `id TEXT PK`, `auditorium_id TEXT NOT NULL FK`, `row_label TEXT NOT NULL`, `col_number INTEGER NOT NULL`, `code TEXT NOT NULL` (p. ej. `F7`), `category TEXT NOT NULL CHECK(category IN ('ESTANDAR','PREFERENCIAL','VIP'))`, `surcharge_cents INTEGER NOT NULL CHECK(surcharge_cents >= 0)` | `UNIQUE(auditorium_id, code)`, `UNIQUE(auditorium_id, row_label, col_number)` | `RF-009`, `RF-016`, `RN-005`, `RN-018` |
| `showtimes` | `id TEXT PK`, `movie_id TEXT NOT NULL FK`, `auditorium_id TEXT NOT NULL FK`, `starts_at_ms INTEGER NOT NULL`, `format TEXT NOT NULL CHECK(format IN ('2D','3D','IMAX'))`, `base_price_cents INTEGER NOT NULL CHECK(base_price_cents >= 0)`, `format_surcharge_cents INTEGER NOT NULL CHECK(format_surcharge_cents >= 0)`, `status TEXT NOT NULL CHECK(status IN ('DISPONIBLE','AGOTADA','FINALIZADA','CANCELADA'))` | `INDEX idx_showtimes_movie_starts (movie_id, starts_at_ms)` | `RF-005`..`RF-008`, `RF-044`, `RF-054`, `RN-001`, `RN-016` |
| `client_sessions` | `id TEXT PK` (token >= 128 bits), `created_at_ms INTEGER NOT NULL`, `last_seen_at_ms INTEGER NOT NULL` | Generado con `crypto.randomBytes(32).toString("base64url")`. Cookie `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=86400` (+ `Secure` bajo HTTPS). | `RF-032`, `RN-010`, `RC-031` |
| `bookings` | `id TEXT PK`, `session_id TEXT NOT NULL FK`, `showtime_id TEXT NOT NULL FK`, `status TEXT NOT NULL CHECK(status IN ('RETENIDA','CONFIRMADA','CONFIRMADA_EN_CAJA','EXPIRADA','CANCELADA'))`, `payment_method TEXT CHECK(payment_method IN ('DIGITAL','EN_CAJA'))`, `total_cents INTEGER NOT NULL CHECK(total_cents >= 0)`, `expires_at_ms INTEGER NOT NULL`, `confirmation_code TEXT UNIQUE`, `idempotency_key TEXT`, `idempotency_outcome TEXT`, `created_at_ms INTEGER NOT NULL`, `confirmed_at_ms INTEGER` | `UNIQUE(session_id, idempotency_key)` (parcial donde `idempotency_key IS NOT NULL`), `INDEX idx_bookings_session_status (session_id, status)`. Al crear retención: `expires_at_ms = Math.min(now + HOLD_TTL_SECONDS * 1000, showtime.starts_at_ms)`. | `RF-011`..`RF-027`, `RF-035`..`RF-043`, `RF-050`..`RF-052`, `RF-056`..`RF-058`, `RN-006`, `RN-008`, `RN-012` |
| `seat_holds` | `id TEXT PK`, `booking_id TEXT NOT NULL FK`, `showtime_id TEXT NOT NULL FK`, `seat_id TEXT NOT NULL FK`, `session_id TEXT NOT NULL FK`, `expires_at_ms INTEGER NOT NULL` | **`UNIQUE(showtime_id, seat_id)`** — garantiza exclusividad absoluta en motor. `INDEX idx_seat_holds_expires (showtime_id, expires_at_ms)`. | `RF-011`, `RF-033`, `RF-036`, `RN-007`, `RN-008`, `RC-005` |
| `booking_seats` | `booking_id TEXT NOT NULL FK`, `showtime_id TEXT NOT NULL FK`, `seat_id TEXT NOT NULL FK`, `seat_code TEXT NOT NULL`, `category TEXT NOT NULL`, `unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents >= 0)` | `PRIMARY KEY (booking_id, seat_id)` y **`UNIQUE(showtime_id, seat_id)`** — garantía absoluta contra doble confirmación (`EP-02`). Solo almacena asientos confirmados (`CONFIRMADA` / `CONFIRMADA_EN_CAJA`). | `RF-021`, `RF-027`, `RN-004`, `RC-005`, `RC-007` |
| `payment_attempts` | `id TEXT PK`, `booking_id TEXT NOT NULL FK`, `payment_method TEXT NOT NULL`, `outcome TEXT NOT NULL CHECK(outcome IN ('APPROVE','DECLINE','ERROR','ISSUE_BOX_OFFICE'))`, `idempotency_key TEXT NOT NULL`, `created_at_ms INTEGER NOT NULL` | `INDEX idx_payment_attempts_booking (booking_id, created_at_ms)`, `INDEX idx_payment_attempts_session_key (idempotency_key)` | `RF-025`, `RF-026`, `RF-041`, `RF-058`, `RC-019` |

### 2.3 Algoritmo de expiración perezosa atómica (Lazy Expiration)

Antes de cualquier lectura de sala/disponibilidad o al inicio de cualquier transacción `BEGIN IMMEDIATE` sobre una función `showtime_id`:
1. Identificar todas las reservas `RETENIDA` con `expires_at_ms <= now` (incluye automáticamente el tope `starts_at_ms` por `RN-008`).
2. Marcar `bookings.status = 'EXPIRADA'` para dichas reservas.
3. Eliminar las filas correspondientes en `seat_holds` (`DELETE FROM seat_holds WHERE expires_at_ms <= ?`).
4. Registrar evento estructurado `HOLD_EXPIRED` por cada reserva expirada (`RC-019`).

---

## 3. Contratos HTTP de Route Handlers (`/api/*`)

Todas las respuestas HTTP incluyen cabeceras de seguridad (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `RC-032`). Todas las rutas de salud, disponibilidad, retenciones y reservas devuelven `Cache-Control: no-store` (`RC-031`) y `Content-Type: application/json; charset=utf-8`. Todas las rutas mutables (`POST`, `PUT`, `PATCH`, `DELETE`) validan que la cabecera `Origin` (cuando esté presente) coincida con el `Host` del servidor (`403 CROSS_ORIGIN_FORBIDDEN`, `RC-032`).

### 3.1 Formato estándar de error

```json
{
  "error": {
    "code": "SEAT_UNAVAILABLE",
    "message": "Uno o más asientos seleccionados ya no están disponibles.",
    "details": {
      "conflictingSeats": ["F7"]
    }
  }
}
```

### 3.2 Catálogo de códigos de error y estados HTTP (`23` códigos deterministas)

| HTTP | `error.code` | Cuándo aplica | Requisitos |
| --- | --- | --- | --- |
| `400` | `INVALID_PAGINATION` | `page < 1`, `pageSize < 1`, `pageSize > 24`, no entero. | `RF-028` |
| `400` | `INVALID_CATALOG_FILTER` | `format` fuera de `2D/3D/IMAX` o `q.trim().length > 100`. | `RF-053` |
| `400` | `INVALID_DATE` | Parámetro `?date=` no cumple `YYYY-MM-DD` o es fecha inexistente. | `RF-054` |
| `400` | `INVALID_SEAT_SELECTION` | `0` asientos, `> 8` asientos, duplicados o asiento ajeno a la sala. | `RF-034`, `RC-016` |
| `400` | `PAYMENT_METHOD_REQUIRED` | Intento de confirmar sin modalidad elegida. | `RF-050` |
| `400` | `INVALID_PAYMENT_METHOD` | Modalidad distinta de `DIGITAL`/`EN_CAJA` o resultado simulado incompatible. | `RF-024`, `RF-025` |
| `400` | `IDEMPOTENCY_KEY_REQUIRED` | Falta cabecera `Idempotency-Key` (o vacía) en confirmación. | `RF-025`, `RF-043` |
| `400` | `INVALID_REQUEST_BODY` | JSON malformado, tipos inválidos o campos no permitidos. | `RC-016` |
| `403` | `HOLD_FORBIDDEN` | Sesión distinta a la propietaria intenta operar sobre `holdId` o `bookingId`. | `RF-039`, `RN-010` |
| `403` | `CROSS_ORIGIN_FORBIDDEN` | Solicitud mutable con cabecera `Origin` ajena al host del servidor. | `RC-032` |
| `404` | `MOVIE_NOT_FOUND` | Película inexistente o `INACTIVA`. | `RF-030` |
| `404` | `SHOWTIME_NOT_FOUND` | Función inexistente. | `RF-055` |
| `404` | `HOLD_NOT_FOUND` | `holdId` inexistente. | `RF-055` |
| `404` | `BOOKING_NOT_FOUND` | `bookingId` inexistente. | `RF-055` |
| `409` | `SHOWTIME_UNAVAILABLE` | Función agotada, cancelada, finalizada o ya iniciada (`starts_at <= now`). | `RF-044`, `RF-056`, `RN-001` |
| `409` | `SEAT_UNAVAILABLE` | Al menos un asiento está `OCUPADO` o `RETENIDO` por otra sesión (`details.conflictingSeats`). | `RF-033`, `EP-02` |
| `409` | `BOOKING_ALREADY_CONFIRMED` | Intento de modificar, cambiar modalidad o cancelar una reserva ya confirmada. | `RF-051` |
| `409` | `IDEMPOTENCY_KEY_CONFLICT` | Misma `Idempotency-Key` reutilizada en otra reserva o con resultado simulado distinto. | `RF-058`, `RN-012` |
| `410` | `HOLD_EXPIRED` | La retención caducó por tiempo (`now >= expires_at_ms`). | `RF-036`, `RF-038`, `RF-042`, `EP-01` |
| `410` | `HOLD_CANCELLED` | La retención fue cancelada manualmente o reemplazada por otra función en la misma sesión. | `RF-057`, `RN-011` |
| `422` | `PAYMENT_DECLINED` | Simulación `DIGITAL` devolvió `DECLINE`; la retención sigue vigente hasta `expires_at_ms`. | `RF-025`, `RF-041` |
| `502` | `PAYMENT_SIMULATION_ERROR` | Simulación `DIGITAL` devolvió `ERROR` técnico recuperable; la retención sigue vigente. | `RF-025`, `RF-041` |
| `503` | `DATABASE_UNAVAILABLE` | Error de conectividad/acceso a SQLite sin detalles internos. | `RF-022`, `RES-009`, `RC-015` |

### 3.3 Mapa de endpoints

| Método y ruta | Propósito | Request (Query / Body / Headers) | Respuesta exitosa | Errores posibles |
| --- | --- | --- | --- | --- |
| `GET /api/health` | Salud técnica (`RES-009`) | — | `200`: `{"status":"ok","database":"sqlite"}` | `503`: `{"status":"error","database":"unavailable"}` |
| `GET /api/movies` | Cartelera paginada, búsqueda sin tildes y filtros (`RF-001`, `RF-003`, `RF-028`, `RF-029`, `RF-031`, `RF-053`) | `?page=1&pageSize=12&q=&genre=&format=` | `200`: `{ items: MovieSummary[], pagination: { page, pageSize, totalItems, totalPages }, filters: { genres: string[], formats: string[] } }` | `400` (`INVALID_PAGINATION`, `INVALID_CATALOG_FILTER`), `503` |
| `GET /api/movies/[movieId]` | Detalle de película (`RF-002`, `RF-030`) | Path `movieId` | `200`: `{ movie: MovieDetail }` | `404` (`MOVIE_NOT_FOUND`), `503` |
| `GET /api/movies/[movieId]/showtimes` | Funciones futuras en `America/Guayaquil` (`RF-005`, `RF-008`, `RF-054`) | Path `movieId`, opcional `?date=YYYY-MM-DD` | `200`: `{ movieId, timeZone: "America/Guayaquil", currency: "USD", serverNowMs, showtimes: ShowtimeSummary[] }` | `400` (`INVALID_DATE`), `404` (`MOVIE_NOT_FOUND`), `503` |
| `GET /api/showtimes/[showtimeId]` | Sala, mapa de asientos y retención activa (`RF-007`, `RF-009`, `RF-010`, `RF-013`, `RF-032`, `RF-037`, `RF-055`) | Path `showtimeId`; emite cookie de sesión si no existe | `200`: `{ showtime, auditorium, currency: "USD", timeZone: "America/Guayaquil", serverNowMs, seats: SeatView[], activeHold: HoldSummary \| null }` | `404` (`SHOWTIME_NOT_FOUND`), `503` |
| `POST /api/holds` | Crear retención temporal atómica (`RF-011`, `RF-016`, `RF-032`..`RF-034`, `RF-044`, `RF-052`, `RF-056`) | Body: `{ showtimeId: string, seatCodes: string[] }` | `201`: `{ hold: HoldDetail, serverNowMs }` | `400`, `403`, `404`, `409` (`SHOWTIME_UNAVAILABLE`, `SEAT_UNAVAILABLE`), `503` |
| `GET /api/holds/[holdId]` | Consultar retención vigente y resumen (`RF-015`, `RF-017`, `RF-018`, `RF-038`, `RF-039`, `RF-055`, `RF-057`) | Path `holdId` + cookie de sesión | `200`: `{ hold: HoldDetail, serverNowMs }` | `403`, `404`, `410` (`HOLD_EXPIRED`, `HOLD_CANCELLED`), `503` |
| `PUT /api/holds/[holdId]/seats` | Modificar asientos retenidos atómicamente (`RF-012`, `RF-016`, `RF-033`, `RF-034`, `RF-039`) | Body: `{ seatCodes: string[] }` | `200`: `{ hold: HoldDetail, serverNowMs }` | `400`, `403`, `404`, `409` (`SEAT_UNAVAILABLE`, `BOOKING_ALREADY_CONFIRMED`), `410` (`HOLD_EXPIRED`, `HOLD_CANCELLED`), `503` |
| `DELETE /api/holds/[holdId]` | Cancelar retención y liberar asientos (`RF-035`, `RF-039`, `RF-051`, `RF-052`) | Path `holdId` + cookie de sesión | `200`: `{ holdId, status: "CANCELADA", releasedSeatCodes: string[] }` | `403`, `404`, `409` (`BOOKING_ALREADY_CONFIRMED`), `410` (`HOLD_EXPIRED`, `HOLD_CANCELLED`), `503` |
| `PATCH /api/holds/[holdId]/payment-method` | Seleccionar modalidad de pago (`RF-024`, `RF-039`, `RF-051`) | Body: `{ paymentMethod: "DIGITAL" \| "EN_CAJA" }` | `200`: `{ hold: HoldDetail, serverNowMs }` | `400`, `403`, `404`, `409`, `410` (`HOLD_EXPIRED`, `HOLD_CANCELLED`), `503` |
| `POST /api/holds/[holdId]/confirm` | Pago simulado y confirmación atómica (`RF-021`, `RF-025`..`RF-027`, `RF-041`..`RF-043`, `RF-050`, `RF-056`, `RF-058`) | Header `Idempotency-Key: <uuid>`; Body: `{ simulatedOutcome?: "APPROVE" \| "DECLINE" \| "ERROR" \| "ISSUE_BOX_OFFICE" }` | `200`: `{ booking: ConfirmedBookingReceipt }` | `400`, `403`, `404`, `409` (`SHOWTIME_UNAVAILABLE`, `IDEMPOTENCY_KEY_CONFLICT`), `410` (`HOLD_EXPIRED`, `HOLD_CANCELLED`), `422` (`PAYMENT_DECLINED`), `502` (`PAYMENT_SIMULATION_ERROR`), `503` |
| `GET /api/bookings/[bookingId]` | Consultar comprobante inmutable (`RF-040`, `RF-039`, `RF-055`) | Path `bookingId` + cookie de sesión | `200`: `{ booking: ConfirmedBookingReceipt }` | `403`, `404`, `503` |

### 3.4 Esquema de `SeatView` en `GET /api/showtimes/[showtimeId]`

```ts
export type SeatDisplayState =
  | "DISPONIBLE"
  | "SELECCIONADO"        // retenido por la sesión actual
  | "BLOQUEADO_TEMPORAL"  // retenido por otra sesión (expires_at_ms > now)
  | "OCUPADO";            // confirmado permanentemente

export interface SeatView {
  seatId: string;
  code: string;           // p. ej. "F7"
  rowLabel: string;       // p. ej. "F"
  colNumber: number;      // p. ej. 7
  category: "ESTANDAR" | "PREFERENCIAL" | "VIP";
  unitPriceCents: number; // calculado en servidor en centavos USD según RN-005
  state: SeatDisplayState;
}
```
