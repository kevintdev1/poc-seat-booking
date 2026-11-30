# Documentación de Requisitos y Especificaciones TDD — CinemaSeat

Este directorio contiene la especificación completa, modular, congelada y 100 % verificable de **CinemaSeat (`poc-seat-booking`)**, redactada conforme a **ISO/IEC/IEEE 29148** (EARS, verbos normativos, independencia de implementación, atomicidad, BDD, Historias de Usuario INVEST y Casos de Uso), **ISO/IEC 25010** (calidad cuantificable) y [skills/requirements.md](../skills/requirements.md) para guiar una implementación íntegra mediante **TDD**.

---

## 1. Mapa de documentos

| Documento | Propósito | Alcance clave |
| --- | --- | --- |
| [PRD.md](PRD.md) | Contexto del producto, capacidades (`CAP-01`..`CAP-04`), exclusiones (N/A), línea base histórica y stack acordado. | Next.js `16.4.6`, React `19.3`, TS `5`, Tailwind `4.3.3`, shadcn/ui + Radix, `node:sqlite`, Vitest, Playwright, Biome, `pnpm`. |
| [domain-and-rules.md](domain-and-rules.md) | Glosario inequívoco, reglas de negocio (`RN-001`..`RN-020`), máquinas de estado, tablas de decisión y parámetros confirmados (`DP-01`..`DP-10`). | Moneda `USD`, zona horaria `America/Guayaquil`, búsqueda sin tildes, TTL recortado a `starts_at` y tabla de recuperación de errores. |
| [user-stories-and-use-cases.md](user-stories-and-use-cases.md) | Representaciones complementarias según propósito (ISO/IEC/IEEE 29148). | `8` Historias de Usuario (`HU-01`..`HU-08`, criterios INVEST) y `5` Casos de Uso estructurados (`CU-01`..`CU-05`). |
| [RF.md](RF.md) | **58 Requisitos Funcionales atómicos** (`RF-001`..`RF-018`, `RF-021`..`RF-060`; `RF-019`/`RF-020` retirados). | Sintaxis EARS estricta, verbo `deberá`, libres de implementación y verificación BDD. |
| [RNF.md](RNF.md) | **33 Requisitos de Calidad ISO/IEC 25010** (`RC-001`..`RC-033`) y **9 Restricciones** (`RES-001`..`RES-009`). | Taxonomía ISO 25010 completa con métricas cuantitativas, umbrales confirmados y exclusiones N/A explícitas. |
| [specs/00-tdd-strategy-and-contracts.md](specs/00-tdd-strategy-and-contracts.md) | Estrategia TDD, reloj inyectable, esquema SQLite (`BEGIN IMMEDIATE`, `UNIQUE`, normalización Unicode) y contratos HTTP `/api/*`. | Contratos completos Request/Response y `23` códigos de error deterministas. |
| [specs/01-catalog-and-showtimes.spec.md](specs/01-catalog-and-showtimes.spec.md) | **24 casos TDD (`TC-CAT-001`..`TC-CAT-024`)** para cartelera, búsqueda sin tildes, filtros, paginación (`EP-03`) y funciones en `America/Guayaquil`. | Unit, Integration SQLite, API y E2E. |
| [specs/02-seat-map-and-holds.spec.md](specs/02-seat-map-and-holds.spec.md) | **24 casos TDD (`TC-SEAT-001`..`TC-SEAT-024`)** para sala, holds con TTL recortado (`EP-01`), concurrencia (`EP-02`) y sincronización. | Unit, Integration (reloj inyectable y concurrencia), API y E2E Playwright. |
| [specs/03-booking-and-payment.spec.md](specs/03-booking-and-payment.spec.md) | **24 casos TDD (`TC-BOOK-001`..`TC-BOOK-024`)** para precios `USD`, resumen, pago simulado, confirmación atómica, idempotencia y red. | Unit, Integration SQLite, API y E2E. |
| [specs/04-nfr-and-scenarios.spec.md](specs/04-nfr-and-scenarios.spec.md) | **31 casos TDD (`TC-NFR-001`..`TC-NFR-026`, `TC-RES-001`..`TC-RES-005`)** + protocolo reproducible de `EP-01`..`EP-03`. | Rendimiento, recursos, fiabilidad, recuperación, seguridad HTTP/CSRF, WCAG, móvil y restricciones. |

---

## 2. Resumen cuantitativo y estado de revisión

| Categoría | Total | Listos (`—`) | Pendientes de confirmación | Requieren corrección (defectos) |
| --- | :---: | :---: | :---: | :---: |
| **Requisitos Funcionales (`RF`)** | 58 | 58 | 0 | **0** |
| **Requisitos de Calidad ISO 25010 (`RC`)** | 33 | 33 | 0 | **0** |
| **Restricciones (`RES`)** | 9 | 9 | 0 | **0** |
| **Total de obligaciones verificables** | **100** | **100** | **0** | **0** |
| **Historias de Usuario (`HU`) / Casos de Uso (`CU`)** | 8 / 5 | 8 / 5 | 0 | **0** |
| **Reglas de negocio (`RN`)** | 20 | 20 | 0 | **0** |
| **Casos de prueba TDD (`TC-*`)** | **103** | — | — | Cobertura **100 %** de las 100 obligaciones |

---

## 3. Matriz de trazabilidad bidireccional (Cero huecos)

### 3.1 Capacidades, Historias y Casos de Uso → Requisitos Funcionales (`RF`) → Specs TDD

| Capacidad / Escenario | `HU` / `CU` | Requisitos (`RF`) | Reglas (`RN`) | Casos TDD (`TC-*`) | Spec |
| --- | --- | --- | --- | --- | --- |
| **CAP-01 / EP-03** Cartelera y paginación | `HU-01`, `CU-01` | `RF-001`, `RF-028`, `RF-029`, `RF-045` | `RN-014` | `TC-CAT-001`..`003`, `006`, `010`..`012`, `017`, `018` | [01-catalog-and-showtimes](specs/01-catalog-and-showtimes.spec.md) |
| **CAP-01** Búsqueda sin tildes y filtros | `HU-02`, `CU-01` | `RF-003`, `RF-031`, `RF-047`, `RF-053` | `RN-014`, `RN-017`, `RN-018` | `TC-CAT-004`, `007`, `011`, `015`, `017`, `021` | [01-catalog-and-showtimes](specs/01-catalog-and-showtimes.spec.md) |
| **CAP-01** Detalle y funciones (`America/Guayaquil`) | `HU-03`, `CU-02` | `RF-002`, `RF-004`..`RF-008`, `RF-030`, `RF-044`, `RF-046`, `RF-054`, `RF-055`, `RF-060` | `RN-001`, `RN-015`, `RN-016`, `RN-018`, `RN-020` | `TC-CAT-008`, `009`, `013`, `014`, `016`, `019`, `020`, `022`..`024`, `TC-SEAT-014` | [01-catalog-and-showtimes](specs/01-catalog-and-showtimes.spec.md) |
| **CAP-02** Mapa de sala, estados y sesión anónima | `HU-04`, `CU-03` | `RF-009`, `RF-010`, `RF-032`, `RF-048`, `RF-060` | `RN-002`, `RN-005`, `RN-010`, `RN-015`, `RN-018` | `TC-SEAT-003`, `013`, `016` | [02-seat-map-and-holds](specs/02-seat-map-and-holds.spec.md) |
| **CAP-03 / EP-02** Retención exclusiva, bordes y conflictos | `HU-05`, `CU-03`, `CU-05` | `RF-011`, `RF-012`, `RF-013`, `RF-014`, `RF-033`, `RF-034`, `RF-039`, `RF-049`, `RF-056` | `RN-001`..`003`, `RN-007`..`010`, `RN-013` | `TC-SEAT-001`, `002`, `004`, `009`..`012`, `017`, `018`, `020`, `021` | [02-seat-map-and-holds](specs/02-seat-map-and-holds.spec.md) |
| **CAP-03 / EP-01** Abandono, expiración, cancelación y recuperación | `HU-06`, `CU-03`, `CU-05` | `RF-018`, `RF-035`..`RF-038`, `RF-052`, `RF-057` | `RN-008`, `RN-009`, `RN-011`, `RN-020` | `TC-SEAT-005`..`008`, `017`, `019`, `022`, `023` | [02-seat-map-and-holds](specs/02-seat-map-and-holds.spec.md) |
| **CAP-04** Resumen `USD`, pago simulado y comprobante | `HU-07`, `CU-04` | `RF-015`..`RF-017`, `RF-021`, `RF-023`..`RF-027`, `RF-040`, `RF-050`, `RF-051`, `RF-055`, `RF-060` | `RN-001`, `RN-004`..`006`, `RN-013`, `RN-015`, `RN-016`, `RN-019` | `TC-BOOK-001`..`005`, `009`..`015`, `017`, `018`, `020`, `022` | [03-booking-and-payment](specs/03-booking-and-payment.spec.md) |
| **CAP-04** Errores, idempotencia y fallos de red | `HU-08`, `CU-04` | `RF-022`, `RF-041`..`RF-043`, `RF-058`, `RF-059` | `RN-006`, `RN-008`, `RN-012`, `RN-020` | `TC-BOOK-006`..`008`, `016`, `019`, `021`, `023`, `024`, `TC-SEAT-024` | [03-booking-and-payment](specs/03-booking-and-payment.spec.md) |

### 3.2 Requisitos de Calidad ISO/IEC 25010 (`RC`) y Restricciones (`RES`) → Specs TDD

| Característica ISO 25010 / Grupo | Requisitos (`RC` / `RES`) | Casos TDD (`TC-*`) | Spec |
| --- | --- | --- | --- |
| **Eficiencia de desempeño** (Tiempo, recursos, capacidad) | `RC-001`..`RC-004`, `RC-008`, `RC-009`, `RC-020`..`RC-024` | `TC-NFR-001`..`004`, `008`, `009`, `018`, `019`, `TC-CAT-010`, `017`, `TC-SEAT-005`, `018` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Fiabilidad** (Madurez, disponibilidad, recuperación, fallos) | `RC-005`..`RC-007`, `RC-025`..`RC-028` | `TC-NFR-005`..`007`, `020`..`022`, `TC-SEAT-009`, `010`, `024`, `TC-BOOK-009` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Usabilidad** (WCAG, teclado, responsive, área táctil, doble clic) | `RC-010`..`RC-012`, `RC-029` | `TC-NFR-010`..`012`, `023`, `TC-BOOK-023` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Compatibilidad y Portabilidad** (Cross-browser, instalabilidad) | `RC-013`, `RC-030` | `TC-NFR-013`, `024` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Seguridad** (SQLi, saneamiento, cookies, cabeceras/CSRF/XSS, auditoría) | `RC-014`..`RC-016`, `RC-019`, `RC-031`, `RC-032` | `TC-NFR-014`, `015`, `017`, `025`, `TC-CAT-015`, `TC-SEAT-013`, `015`, `TC-BOOK-010`, `016` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Mantenibilidad** (Tipado/lint, cobertura, modularidad FSD) | `RC-017`, `RC-018`, `RC-033` | `TC-NFR-016`, `026` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |
| **Restricciones de stack y alcance** | `RES-001`..`RES-009` | `TC-RES-001`..`005`, `TC-CAT-005` | [04-nfr-and-scenarios](specs/04-nfr-and-scenarios.spec.md) |

---

## 4. Registro de Decisiones Confirmadas (`DP-01`..`DP-10`)

Todas las decisiones operativas han sido confirmadas y congeladas (ver detalle completo en [domain-and-rules.md §5](domain-and-rules.md#5-parámetros-de-negocio-confirmados)):

| ID | Decisión | Valor oficial confirmado |
| --- | --- | --- |
| `DP-01` | Plazo de expiración de retención (`HOLD_TTL_SECONDS`) | `300 s`, recortado a `starts_at` si falta menos (`RN-008`) |
| `DP-02` | Extensión de TTL al modificar asientos (`HOLD_MODIFY_EXTENDS_TTL`) | `false` (conserva `expires_at` original) |
| `DP-03` | Máximo de asientos por reserva (`MAX_SEATS_PER_RESERVATION`) | `8` asientos |
| `DP-04` | Paginación del catálogo (`DEFAULT_PAGE_SIZE` / `MAX_PAGE_SIZE`) | `12` por defecto / `24` máximo |
| `DP-05` | Política de ocupación en pago `EN_CAJA` (`BOX_OFFICE_POLICY`) | Ocupación definitiva al emitir comprobante `CONFIRMADA_EN_CAJA` |
| `DP-06` | Refresco de disponibilidad en sala (`AVAILABILITY_SYNC_INTERVAL_MS`) | Polling `5000 ms` + refresco inmediato en foco, mutación y conflicto |
| `DP-07` | Umbrales cuantitativos de rendimiento (`EP-03` y API) | Catálogo p95 `< 150 ms`, búsqueda filtrada p95 `< 200 ms`, payload `<= 32 KiB`, render `< 500 ms`, sala/reserva p95 `< 250 ms` |
| `DP-08` | Carga concurrente objetivo (`CONCURRENCY_TARGET_SESSIONS`) | `50` sesiones mixtas (`20` en contención directa del mismo asiento) |
| `DP-09` | Moneda y zona horaria del cine (`CINEMASEAT_CURRENCY` / `CINEMASEAT_TIMEZONE`) | `USD` (`$`, 2 decimales) y `America/Guayaquil` (`UTC-5`, Ecuador) |
| `DP-10` | Políticas de casos borde | Recorte `min(now + 300 s, starts_at)`, cancelación al quitar último asiento en UI y búsqueda insensible a tildes/mayúsculas en español |

---

## 5. Orden recomendado de implementación TDD

1. **Slice 0 (Base técnica y restricciones):** Next.js `16.4.6` + React `19.3` + TS `5` + Tailwind `4.3.3` + shadcn/ui + `node:sqlite` + `/api/health` + fronteras FSD (`TC-RES-001`..`005`, `TC-NFR-026`).
2. **Slice 1 (Dominio puro):** `pricing` (`USD`), `pagination`, normalización Unicode sin tildes (`RN-017`), fechas `America/Guayaquil` (`RN-016`), `seat-selection`, recorte TTL y códigos `RN-019` (`TC-CAT-001`..`004`, `021`, `022`, `TC-SEAT-001`..`003`, `TC-BOOK-001`..`003`).
3. **Slice 2 (Esquema SQLite y seeds `10/100/500/1000`):** DDL, columna `title_normalized`, índices y seeds (`TC-CAT-005`..`009`).
4. **Slice 3 (Motor transaccional de holds, confirmación y recuperación):** Expiración perezosa + `BEGIN IMMEDIATE` + idempotencia estricta + logger JSON (`TC-SEAT-004`..`012`, `015`, `021`, `022`, `TC-BOOK-004`..`009`, `021`, `TC-NFR-021`).
5. **Slice 4 (Route Handlers `/api/*` y seguridad HTTP):** Contratos HTTP, cookies (`HttpOnly`/`SameSite=Lax`/`Max-Age`/`Secure`), cabeceras de seguridad/CSRF y validación estricta (`TC-CAT-010`..`016`, `023`, `TC-SEAT-013`..`014`, `TC-BOOK-010`..`016`, `022`, `TC-NFR-014`, `015`, `025`).
6. **Slice 5 (Interfaz React + shadcn/ui + E2E + `EP-01`..`EP-03`):** Vistas accesibles/responsivas (WCAG 2.1 AA + área táctil `>= 24×24 px`), manejo de red y pruebas completas (`TC-CAT-017`..`020`, `024`, `TC-SEAT-016`..`020`, `023`, `024`, `TC-BOOK-017`..`020`, `023`, `024`, `TC-NFR-001`..`013`, `016`..`020`, `022`..`024`).
