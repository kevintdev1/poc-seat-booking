# Spec TDD 02 — Mapa de Sala, Retenciones Temporales, Abandono y Concurrencia (`CAP-02`, `CAP-03`, `EP-01`, `EP-02`)

**Requisitos cubiertos:** `RF-009`..`RF-014`, `RF-018`, `RF-032`..`RF-039`, `RF-044`, `RF-048`, `RF-049`, `RF-052`, `RF-056`, `RF-057`, `RF-059`, `RF-060`, `RC-005`, `RC-007`..`RC-009`, `RC-019`, `RC-023`, `RC-028`, `RC-029`, `RC-031`.  
**Archivos de prueba destino (Vitest + Playwright):**
- `tests/unit/seat-selection.test.ts`
- `tests/integration/holds-concurrency.test.ts`
- `tests/integration/holds-expiration.test.ts`
- `tests/api/holds-contract.test.ts`
- `tests/e2e/ep01-abandonment.spec.ts`
- `tests/e2e/ep02-concurrency.spec.ts`

---

## 1. Casos TDD — Validación de selección y reglas de retención (Unit)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-SEAT-001` | `RF-034`, `RN-003` | `MAX_SEATS_PER_RESERVATION=8` | Se valida `seatCodes`: `[]`, `["F7","F7"]`, `9` códigos distintos o `"Z99"` | Cada caso lanza `DomainError` con código `INVALID_SEAT_SELECTION`. |
| `TC-SEAT-002` | `RF-011`, `RF-056`, `RN-008` | Reloj fijo en `t0`, `HOLD_TTL_SECONDS=300` | Se calcula `expiresAtMs` cuando `startsAt = t0 + 3600s` y cuando `startsAt = t0 + 120s`; se evalúa `isHoldExpired` en `expiresAt - 1`, `expiresAt`, `expiresAt + 1` | Caso 1: `expiresAt === t0 + 300_000`. Caso 2 (recorte): `expiresAt === t0 + 120_000`. `isHoldExpired` retorna `false`, `true`, `true` respectivamente. |
| `TC-SEAT-003` | `RF-010`, `RF-048` | Asiento `RETENIDO` perteneciente a `sess-A` | Se mapea a `SeatDisplayState` y `isInteractive` para `sess-A` y `sess-B` | Para `sess-A`: `"SELECCIONADO"`, `isInteractive: true`. Para `sess-B`: `"BLOQUEADO_TEMPORAL"`, `isInteractive: false`. |

---

## 2. Casos TDD — Expiración y Recuperación `EP-01` (Integration con reloj inyectable)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-SEAT-004` | `RF-011`, `RF-014`, `EP-01` | Reloj en `t0`; función `sh-001` con `F7` y `F8` libres | Sesión A crea hold `[F7, F8]` en `t0`; reloj avanza a `t0 + 299s`; sesión B intenta retener `[F7]` | En `t0 + 299s`, B recibe `409 Conflict` (`SEAT_UNAVAILABLE`, `conflictingSeats: ["F7"]`) y `F7, F8` siguen `RETENIDO` por A. |
| `TC-SEAT-005` | `RF-036`, `RC-008`, `EP-01` | Hold de A sobre `[F7, F8]` creado en `t0`, nunca confirmado | Reloj avanza a `t0 + 300s` (borde exacto); B consulta `sh-001` y retiene `[F7, F8]` | La lectura expira el hold de A (`bookings.status = 'EXPIRADA'`, `0` filas en `seat_holds` para A), muestra `F7, F8` libres y la retención de B responde `201 Created`. |
| `TC-SEAT-006` | `RF-037`, `RN-009`, `EP-01` | Hold de A sobre `[F7, F8]` creado en `t0` (`expiresAt = t0 + 300s`) | Reloj avanza a `t0 + 120s`; A vuelve a consultar `GET /api/showtimes/sh-001` | `activeHold` devuelve mismo `holdId`, `seats: ["F7","F8"]` y `expiresAtMs === t0 + 300_000` (NO reiniciado). |
| `TC-SEAT-007` | `RF-038`, `RF-042`, `EP-01` | Hold de A sobre `[F7, F8]` creado en `t0` | Reloj avanza a `t0 + 301s`; A intenta `GET /api/holds/{holdId}` o `PUT /api/holds/{holdId}/seats` | Ambas devuelven `410 Gone` (`HOLD_EXPIRED`); si nadie los tomó, A puede crear un nuevo `POST /api/holds`. |
| `TC-SEAT-008` | `RF-035`, `RF-052`, `RN-011` | Hold activo de A sobre `[F7, F8]` en `sh-001` en `t0 + 30s` | A invoca `DELETE /api/holds/{holdId}` (caso 1) o crea nuevo hold en `sh-002` (caso 2) | El hold previo pasa a `CANCELADA`, `F7, F8` quedan `DISPONIBLE` en `sh-001` y B puede retenerlos de inmediato. |
| `TC-SEAT-021` | `RF-056`, `RN-001`, `RN-008` | Función `sh-soon` con `starts_at = t0 + 120s` y `F7` libre | Sesión A crea hold `[F7]` en `t0`; reloj avanza a `t0 + 120s`; A intenta confirmar | `expiresAt === t0 + 120s`; al llegar a `t0 + 120s` la retención expira, confirmar responde `410`/`409` y `0` asientos quedan ocupados. |
| `TC-SEAT-022` | `RF-057`, `RN-011` | Sesión A tiene `hold-1` en `sh-001` y crea `hold-2` en `sh-002` desde otra pestaña | Pestaña 1 invoca `GET`, `PUT /seats` o `POST /confirm` sobre `hold-1` | Todas las operaciones sobre `hold-1` devuelven `410 Gone` con `error.code === "HOLD_CANCELLED"` (distinto de `HOLD_EXPIRED`). |

---

## 3. Casos TDD — Exclusividad y Concurrencia `EP-02` (Integration + API)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-SEAT-009` | `RF-011`, `RF-033`, `RC-005`, `EP-02` | Función `sh-001` con `F7` disponible | 20 sesiones disparan simultáneamente (`Promise.all`) `POST /api/holds` para `["F7"]` (10 corridas) | En 10/10 corridas: exactamente `1` respuesta `201`, `19` respuestas `409` (`conflictingSeats: ["F7"]`), `0` errores `500`, y `1` fila en `seat_holds`. |
| `TC-SEAT-010` | `RF-033`, `RC-007`, `RN-013`, `EP-02` | `sh-001` con `F7, F8, F9` disponibles | A solicita `[F7, F8]` y B solicita `[F8, F9]` simultáneamente | Una sesión obtiene `201` con 2 asientos y la otra `409` (`conflictingSeats: ["F8"]`); el asiento no solapado de la perdedora queda `DISPONIBLE` (`0` bloqueos parciales). |
| `TC-SEAT-011` | `RF-012`, `RN-009`, `RN-013` | A tiene hold vigente `[F7, F8]` (`expiresAt = t0 + 300s`); `F9` libre, `F10` ocupado | Caso 1: A actualiza a `[F7, F9]` en `t0 + 60s`. Caso 2: A intenta `[F7, F10]` | Caso 1: `200 OK`, `F8` libre, `expiresAt` inalterado (`t0 + 300s`). Caso 2: `409` (`["F10"]`), hold `[F7, F8]` intacto. |
| `TC-SEAT-012` | `RF-039`, `RN-010` | Hold `hold-A` creado por sesión A | Sesión B envía `GET`, `PUT /seats`, `PATCH /payment-method`, `DELETE` y `POST /confirm` sobre `hold-A` | Las 5 llamadas responden `403 Forbidden` (`HOLD_FORBIDDEN`); `hold-A` queda intacto. |
| `TC-SEAT-013` | `RF-032`, `RC-031` | Cliente HTTP sin cookie | `GET /api/showtimes/sh-001` | Emite `Set-Cookie` con token >= 32 chars, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age <= 86400` y cabecera `Cache-Control: no-store`. |
| `TC-SEAT-014` | `RF-044`, `RN-001` | Función `sh-past` (`starts_at <= now`) y `sh-cancel` (`CANCELADA`) | Sesión A envía `POST /api/holds` sobre ambas | Responden `409 Conflict` (`SHOWTIME_UNAVAILABLE`) y `0` filas en `seat_holds`. |
| `TC-SEAT-015` | `RC-019` | Captura de logs estructurados activa | Se ejecutan creación, conflicto `409`, modificación, cancelación y expiración | Cada evento emite JSON válido con `timestamp`, `event`, `showtimeId`, `seatCodes`, `httpStatus` y `sessionHash` (sin cookie cruda). |

---

## 4. Casos TDD — Interfaz y Escenarios End-to-End (Playwright)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-SEAT-016` | `RF-009`, `RF-010`, `RF-048`, `RF-060` | Sala con asientos en los 4 estados | Sesión A carga la vista de sala | Muestra filas/columnas, pantalla, leyenda de los 4 estados, precios `$X.XX`, y solo `DISPONIBLE`/`SELECCIONADO` están habilitados. |
| `TC-SEAT-017` | `RF-014`, `RF-018`, `RF-037`, `RF-049` | Sesión A con `F7, F8` retenidos | Navega a resumen/pago → vuelve a sala → recarga antes de `expires_at` | Conserva `F7, F8`, mismo `holdId` y temporizador `MM:SS` decreciente sin reiniciarse. |
| `TC-SEAT-018` | `RF-013`, `RC-009`, `RC-023` | Dos contextos Playwright A y B sobre `sh-001` | A selecciona `F7` (pasivo); luego A selecciona `F8` y B intenta seleccionar `F8` (conflicto) | En B, `F7` cambia automáticamente en `<= 6 s`; tras conflicto `409` en `F8`, B actualiza el estado de `F8` en `<= 1 s`. |
| `TC-SEAT-019` | `EP-01` (`RF-036`, `RF-038`, `RF-049`) | Servidor con `HOLD_TTL_SECONDS` de prueba (p. ej. `5 s` en CI o `300 s` oficial) | A selecciona `F7, F8`, avanza a pago y cierra pestaña; tras `TTL + 1 s`, B abre `sh-001` y retiene `F7, F8`; A reabre checkout | B ve `F7, F8` libres y los retiene; A ve aviso de expiración (`HOLD_EXPIRED`) con botón «Volver a seleccionar asientos». |
| `TC-SEAT-020` | `EP-02` (`RF-033`, `RC-005`) | Dos contextos privados A y B en `sh-001` con `F7` libre | Ambos intentan seleccionar `F7` simultáneamente y confirmar | Exactamente uno completa la compra; el otro recibe alerta `409` con «Elegir otros asientos»; `1` sola confirmación final. |
| `TC-SEAT-023` | `RF-052` | Sesión A en vista de sala con único asiento `F7` seleccionado | A hace clic nuevamente sobre `F7` para deseleccionarlo | La UI invoca `DELETE /api/holds/{holdId}`, oculta el temporizador y libera `F7` de inmediato para otras sesiones. |
| `TC-SEAT-024` | `RC-028`, `RF-059` | Sesión A en vista de sala con polling activo | Se aborta 1 petición de refresco `GET /api/showtimes/{id}` y luego se restaura | `0` excepciones `pageerror` y la sincronización se recupera automáticamente en el siguiente ciclo (`<= 5 s`). |
