# Spec TDD 04 — Verificación ISO/IEC 25010 (`RC` / `RES`) y Protocolo Reproducible `EP-01`..`EP-03`

**Requisitos cubiertos:** `RC-001`..`RC-033` (ISO/IEC 25010) y `RES-001`..`RES-009`, más el protocolo completo de evidencia de `EP-01`, `EP-02` y `EP-03`.  
**Archivos de prueba destino (Vitest + Playwright):**
- `tests/perf/catalog-pagination.test.ts` (`EP-03`, `RC-001`, `RC-002`, `RC-020`, `RC-021`)
- `tests/perf/concurrency-load.test.ts` (`EP-02`, `RC-004`..`RC-007`, `RC-024`..`RC-026`)
- `tests/integration/recovery-and-install.test.ts` (`RC-027`, `RC-030`)
- `tests/security/api-hardening.test.ts` (`RC-014`..`RC-016`, `RC-031`, `RC-032`)
- `tests/architecture/constraints.test.ts` (`RES-001`..`RES-009`, `RC-017`, `RC-018`, `RC-033`)
- `tests/e2e/a11y-responsive.spec.ts` (`RC-010`..`RC-013`, `RC-029`)
- `tests/e2e/ep03-catalog-perf.spec.ts` (`EP-03`, `RC-003`, `RC-022`)

---

## 1. Matriz TDD de Requisitos de Calidad ISO/IEC 25010 (`RC-001`..`RC-033`)

| ID | Requisito | Capa / Herramienta | Procedimiento verificable | Criterio de aprobación |
| --- | --- | --- | --- | --- |
| `TC-NFR-001` | `RC-001`, `EP-03` | Vitest contra `next start` | Sembrar `10`, `100`, `500` y `1.000` películas. Por volumen, ejecutar 3 rondas × 10 solicitudes a `GET /api/movies?page=1&pageSize=12` y `page=2`. | p95 `< 150 ms` en los 4 volúmenes, sin degradación lineal. |
| `TC-NFR-018` | `RC-020`, `EP-03` | Vitest contra `next start` | Sobre `1.000` películas, enviar 30 consultas combinando `q` (con/sin tildes), `genre` y `format`. | p95 `< 200 ms`. |
| `TC-NFR-002` | `RC-002`, `RC-021`, `EP-03` | Vitest contra `next start` | Medir `Buffer.byteLength(rawBody, "utf8")` de `GET /api/movies?page=1&pageSize=12` en `10`, `100`, `500` y `1.000` películas. | `<= 32 KiB` en todos los volúmenes y diferencia `100` vs `1.000` `< 15 %`. |
| `TC-NFR-003` | `RC-003`, `RC-022`, `EP-03` | Playwright Chromium | Cargar `/` contra los 4 datasets (3 corridas limpias por volumen), midiendo red, render interactivo y conteo `[data-testid="movie-card"]`. | Render interactivo `< 500 ms` con `1.000` películas y `<= 12` tarjetas en DOM. |
| `TC-NFR-004` | `RC-004` | Vitest contra `next start` | Con `1.000` películas y sala de `200` asientos bajo `10` sesiones concurrentes, ejecutar 50 muestras por cada endpoint de detalle, funciones, sala, hold, pago y confirmación. | Latencia p95 `< 250 ms` en cada operación medida. |
| `TC-NFR-005` | `RC-005`, `EP-02` | Vitest + SQLite en disco | 10 corridas donde 20 sesiones independientes compiten simultáneamente sobre `F7` para retener y confirmar. | `10/10` corridas con `1` éxito, `19` conflictos `409`, `0` errores `500` y `0` confirmaciones duplicadas. |
| `TC-NFR-006` | `RC-006`, `RC-025` | Vitest contra `next start` | Simular `50` sesiones concurrentes durante `60 s` sobre asientos disjuntos + lecturas de cartelera/sala. | Éxito `>= 99 %`, `0` errores `500` / `SQLITE_BUSY` no controlados, `PRAGMA integrity_check === "ok"`, `PRAGMA foreign_key_check` vacío. |
| `TC-NFR-019` | `RC-024` | Vitest + `process.memoryUsage()` | Muestrear RSS cada 5 s durante la corrida de 60 s con 50 sesiones y 1.000 películas, más 5 s de reposo final. | Pico `RSS < 512 MiB` y crecimiento neto de heap post-reposo `< 10 %`. |
| `TC-NFR-020` | `RC-026` | Vitest contra `next start` | Durante la corrida de 60 s con 50 sesiones, sondear `GET /api/health` cada 2 s y computar disponibilidad global. | Disponibilidad `>= 99,5 %` y cada sondeo de `/api/health` `< 100 ms`. |
| `TC-NFR-007` | `RC-007`, `EP-02` | Vitest + SQLite | 10 corridas de contención cruzada `[F7, F8]` vs `[F8, F9]` simultáneas. | `0` retenciones o confirmaciones parciales en el `100 %` de corridas. |
| `TC-NFR-021` | `RC-027` | Vitest + proceso hijo `next start` | Persistir `100` reservas confirmadas y `20` retenciones vigentes; matar servidor (`SIGKILL`), reiniciar y auditar tiempo hasta `/api/health` = `200` y datos en BD. | Arranque saludable `< 5 s` y `100 %` de reservas confirmadas y retenciones vigentes preservadas (`RPO = 0`). |
| `TC-NFR-008` | `RC-008`, `EP-01` | Vitest (reloj inyectable) + Playwright | Verificar `expires_at - 1 ms` (bloqueado), `expires_at` (liberado) y E2E real tras `expires_at + 1 s`. | `0` asientos huérfanos bloqueados con precisión `<= 1 s`. |
| `TC-NFR-009` | `RC-009`, `RC-023` | Playwright (2 contextos) | Abrir `sh-001` en A y B; mutar `F7` en A (pasivo) y provocar conflicto `409` en B. | Reflejo pasivo `<= 6 s` y actualización tras conflicto `<= 1 s`. |
| `TC-NFR-022` | `RC-028` | Playwright | Interrumpir red en `GET /api/showtimes/{id}` durante 1 ciclo de polling y restaurarla. | `0` `pageerror` y reanudación automática en `<= 5 s`. |
| `TC-NFR-010` | `RC-010` | Playwright + `@axe-core/playwright` | Inspeccionar WCAG 2.1 AA en `/`, `/movies/[id]`, `/showtimes/[id]`, `/checkout/[holdId]`, `/bookings/[id]` (normal y error). | `0` violaciones `critical`/`serious` y contraste `>= 4,5:1`. |
| `TC-NFR-011` | `RC-011` | Playwright (`page.keyboard`) | Completar todo el flujo de compra únicamente con teclado. | `100 %` completado, foco visible y `0` trampas de foco. |
| `TC-NFR-012` | `RC-012` | Playwright (5 viewports) | Renderizar las 5 vistas en `360×800`, `390×844`, `768×1024`, `1280×800`, `1440×900`. | `scrollWidth <= innerWidth` en el `100 %` y CTAs visibles/accionables. |
| `TC-NFR-023` | `RC-029` | Playwright (`360×800`) | Medir `getBoundingClientRect()` de cada botón de asiento y CTA + disparar doble clic (`< 300 ms`) al confirmar. | Área táctil `>= 24×24 CSS px` en el `100 %` y `1` sola petición en curso. |
| `TC-NFR-013` | `RC-013` | Playwright multi-navegador | Correr `pnpm test:e2e` en `chromium`, `firefox` y `webkit`. | `100 %` aprobado en los 3 motores con `0` `pageerror` ni `5xx`. |
| `TC-NFR-024` | `RC-030` | Script CLI / Vitest | Medir tiempo de `pnpm build` + seed `1.000` películas + arranque `next start` hasta `GET /api/health` = `200`. | Tiempo total `< 60 s` sin intervención manual. |
| `TC-NFR-014` | `RC-014` | Auditoría estática + Vitest | Enviar vectores SQLi en todos los parámetros + auditar `src/db/` y `src/features/` contra interpolación SQL. | `0` alteraciones, `0` fugas, `0` respuestas `500`, `100 %` parametrizado. |
| `TC-NFR-015` | `RC-015`, `RC-016`, `RC-031` | Vitest HTTP | Inspeccionar `Set-Cookie` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age <= 86400`, `Secure` con HTTPS), `Cache-Control: no-store`, saneamiento de errores y payloads manipulados. | `100 %` cabeceras conformes, `0` fugas `SQLITE_`/stack, `100 %` recálculo en servidor. |
| `TC-NFR-025` | `RC-032` | Vitest HTTP + Playwright | Verificar `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, envío `POST/PUT/PATCH/DELETE` con `Origin: https://evil.example` y payload `<script>` en `q`. | Cabeceras presentes al `100 %`, mutaciones cross-origin rechazadas con `403 CROSS_ORIGIN_FORBIDDEN`, `0` ejecución XSS. |
| `TC-NFR-016` | `RC-017`, `RC-018` | CLI (`pnpm typecheck && pnpm lint && pnpm test --coverage`) | Ejecutar verificación estática, suite completa y reporte de cobertura sobre dominio puro. | Código de salida `0`, `0` errores TS/Biome, `0` pruebas fallidas, cobertura de líneas de dominio `>= 85 %`. |
| `TC-NFR-026` | `RC-033` | Vitest (`tests/architecture/constraints.test.ts`) | Escanear imports en `src/` validando fronteras FSD y aislamiento servidor. | `0` imports de `src/db/*` desde archivos `"use client"` y `0` imports cruzados directos entre `src/features/<A>` y `src/features/<B>`. |
| `TC-NFR-017` | `RC-019` | Vitest | Interceptar logs JSON emitidos durante `EP-01` y `EP-02`. | Cada evento crítico emite JSON válido con `timestamp`, `event`, `showtimeId`, `seatCodes`, `httpStatus` y `sessionHash` (sin cookie cruda). |

---

## 2. Matriz TDD de Restricciones (`RES-001`..`RES-009`)

| ID | Requisito | Método de comprobación automatizado | Criterio de aprobación |
| --- | --- | --- | --- |
| `TC-RES-001` | `RES-001`, `RES-002`, `RES-003` | Inspección automatizada de `package.json`, `next.config.ts` y `components.json` | `next@16.4.6`, `react@19.3.x`, `typescript@^5`, `tailwindcss@4.3.3`, Radix + shadcn configurados; sin `output: "export"` ni `runtime = "edge"` en rutas con SQLite. |
| `TC-RES-002` | `RES-004`, `RES-005` | Escaneo de imports en `src/` y comprobación de `pnpm build` | Uso exclusivo de `node:sqlite`, cero ORM/drivers externos en `package.json`, `import "server-only"` en `src/db/sqlite.ts`, BD fuera de `public/`, `pnpm build` no crea archivo SQLite. |
| `TC-RES-003` | `RES-006`, `RES-007` | Auditoría de rutas `src/app/` y mock de red saliente en pruebas de pago | `0` rutas `/admin` o de registro obligatorio; `0` solicitudes HTTP externas al confirmar pago `DIGITAL` o `EN_CAJA`. |
| `TC-RES-004` | `RES-008` | Ejecución del script seed con `--movies=10|100|500|1000` | Conteo exacto en SQLite para los 4 volúmenes y existencia de función futura con `F7` y `F8` disponibles. |
| `TC-RES-005` | `RES-009` | Prueba HTTP `GET /api/health` con BD operativa y con `CINEMASEAT_DATABASE_PATH` inaccesible | `200` `{"status":"ok","database":"sqlite"}` y `503` `{"status":"error","database":"unavailable"}`, ambos con `Cache-Control: no-store`. |

---

## 3. Protocolo reproducible de los Escenarios de Prueba (`EP-01`, `EP-02`, `EP-03`)

### 3.1 `EP-01` — Abandono del proceso de compra
- **Precondiciones:** Función `sh-ep01` en estado `DISPONIBLE` con `F7` y `F8` libres. Pago simulado activo. `HOLD_TTL_SECONDS = 300` (o valor de prueba documentado en CI).
- **Procedimiento verificable:**
  1. Sesión A abre `sh-ep01` y selecciona `F7` y `F8` (`POST /api/holds` → `201 Created`). Registrar `t0` y `expiresAt`.
  2. A avanza hasta pago simulado sin confirmar y cierra la pestaña.
  3. **Control intermedio (`t < expiresAt`):** Verificar que B ve `F7, F8` bloqueados (`409`) y que si A reabre antes de `expiresAt` recupera selección y contador real (`RF-037`).
  4. **Control post-expiración (`t >= expiresAt`):** Superado el plazo (`300 s`), B consulta `sh-ep01` y retiene `F7, F8` (`201 Created`, `RF-036`).
  5. Sesión A regresa a su checkout abandonado → ve aviso `HOLD_EXPIRED` sin poder confirmar asientos vencidos (`RF-038`, `RF-042`).
- **Evidencia obligatoria:** Capturas en `t0`, `t < expiresAt` y `t >= expiresAt`, marcas UTC y `America/Guayaquil`, IDs y logs JSON (`RC-019`).

### 3.2 `EP-02` — Selección concurrente del mismo asiento
- **Precondiciones:** Dos sesiones independientes A y B sobre `sh-ep02` con `F7` libre.
- **Procedimiento verificable:**
  1. Abrir `sh-ep02` simultáneamente en A y B.
  2. Disparar la selección de `F7` casi simultáneamente (y repetir en `TC-SEAT-009` × 10 corridas con 20 sesiones).
  3. Intentar avanzar y confirmar compra en ambas sesiones.
  4. Auditar respuestas HTTP y `SELECT COUNT(*) FROM booking_seats` para `F7`.
- **Resultado esperado:** Exactamente `1` sesión adquiere y confirma; la otra recibe `409 Conflict` (`SEAT_UNAVAILABLE`, `conflictingSeats: ["F7"]`); `0` confirmaciones duplicadas en `10/10` corridas.

### 3.3 `EP-03` — Rendimiento del catálogo paginado (`10`, `100`, `500` y `1.000` películas)
- **Precondiciones:** Datasets reproducibles de `10`, `100`, `500` y `1.000` películas (`RES-008`). Mismo equipo, navegador y build de producción (`pnpm build && pnpm start`).
- **Procedimiento verificable:**
  1. Sembrar cada volumen (`10`, `100`, `500`, `1.000`) y ejecutar al menos **3 repeticiones** midiendo latencia API (`RC-001`), búsqueda filtrada (`RC-020`), bytes transferidos (`RC-002`, `RC-021`), tiempo de renderizado interactivo (`RC-003`) y nodos DOM (`RC-022`).
  2. Comparar métricas entre volúmenes verificando comportamiento `O(pageSize)`.

---

## 4. Plantilla de Registro de Resultados (Evidencia Formal)

| Campo | Registro |
| --- | --- |
| **Escenario** | `EP-01` / `EP-02` / `EP-03` |
| **Fecha y hora (UTC / Guayaquil)** | `YYYY-MM-DDTHH:mm:ssZ` (`America/Guayaquil`) |
| **Responsable** | `<Nombre / Agente>` |
| **Versión / Commit** | `<git rev-parse --short HEAD>` |
| **Entorno** | Node.js `>= 24`, Next.js `16.4.6`, OS, navegador y versión |
| **Datos utilizados** | Dataset (`10/100/500/1000`), `showtimeId`, asientos (`F7, F8`), parámetros (`HOLD_TTL_SECONDS`, `pageSize`) |
| **Resultado esperado** | Citar `RF-*` / `RC-*` exactos |
| **Resultado observado** | Mediciones reales (latencia red/servidor/render, bytes, códigos HTTP, estado BD) |
| **Evidencia adjunta** | Rutas a capturas, trazas de red, logs JSON y salida de `pnpm test` |
| **Hallazgo / Estado** | `APROBADO` / `FALLIDO` tras repetición en condiciones idénticas |
