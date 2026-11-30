# Spec TDD 01 — Cartelera, Búsqueda, Paginación y Funciones (`CAP-01`, `EP-03`)

**Requisitos cubiertos:** `RF-001`..`RF-008`, `RF-028`..`RF-031`, `RF-044`..`RF-047`, `RF-053`..`RF-055`, `RF-060`, `RC-001`..`RC-003`, `RC-014`, `RC-020`..`RC-022`, `RES-008`.  
**Archivos de prueba destino (Vitest + Playwright):**
- `tests/unit/pagination.test.ts`
- `tests/integration/catalog-repository.test.ts`
- `tests/api/catalog-and-showtimes.test.ts`
- `tests/e2e/catalog-flow.spec.ts`

---

## 1. Casos TDD — Dominio puro de paginación, búsqueda y fechas (Unit)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-CAT-001` | `RF-001`, `RN-014` | `DEFAULT_PAGE_SIZE=12`, `MAX_PAGE_SIZE=24` | Se normalizan parámetros vacíos `{}` | Devuelve `{ page: 1, pageSize: 12, offset: 0 }`. |
| `TC-CAT-002` | `RF-001`, `RN-014` | `totalItems=25`, `pageSize=12` | Se calculan metadatos para páginas `1`, `2`, `3` y `totalItems=0` | `totalPages === 3`, offsets `0`, `12`, `24`. Para `totalItems=0`, `totalPages === 0`. |
| `TC-CAT-003` | `RF-028` | `MAX_PAGE_SIZE=24` | Se validan entradas inválidas: `page=0`, `page=-2`, `page=1.5`, `page="abc"`, `pageSize=0`, `pageSize=-1`, `pageSize=25`, `pageSize="100"` | Cada entrada lanza `DomainError` con código `INVALID_PAGINATION`. |
| `TC-CAT-004` | `RF-003`, `RN-017`, `RC-014` | Términos `"  Acción 100% _test'  "` y `"El Niño de Córcega"` | Se normaliza para búsqueda sin tildes y cláusula `LIKE ... ESCAPE '\'` | Recorta espacios, pliega a minúsculas sin diacríticos (`accion`, `el nino de corcega`) y escapa `%`, `_` y `\` como literales. |
| `TC-CAT-021` | `RF-053`, `RN-017`, `RN-018` | Validación de filtros de cartelera | Se envían `format="4DX"`, `q` de `101` caracteres y `q="   "` | `format="4DX"` y `q.length=101` lanzan `INVALID_CATALOG_FILTER`; `q="   "` se normaliza a `undefined` (sin filtro). |
| `TC-CAT-022` | `RF-054`, `RN-016` | Zona horaria `America/Guayaquil` (`UTC-5`) | Se calcula rango epoch UTC para `date="2026-12-01"` y se validan `"2026-02-30"` y `"abc"` | `2026-12-01` produce `[2026-12-01T05:00:00Z, 2026-12-02T05:00:00Z)`; fechas inválidas lanzan `INVALID_DATE`. |

---

## 2. Casos TDD — Repositorio SQLite y semillas reproducibles (Integration)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-CAT-005` | `RES-008` | Base SQLite vacía | Se ejecuta el generador de seed con volúmenes `10`, `100`, `500` y `1000` | En cada ejecución `SELECT COUNT(*) FROM movies WHERE status='ACTIVA'` coincide exactamente con `10`, `100`, `500` y `1000`; existen funciones futuras con `F7` y `F8` disponibles. |
| `TC-CAT-006` | `RF-001` | 25 películas `ACTIVA` + 3 `INACTIVA` | Se consultan secuencialmente `page=1`, `2`, `3` con `pageSize=12` | Retornan `12`, `12` y `1` películas respectivamente; `0` películas `INACTIVA`; unión de `25` IDs únicos sin solapamientos ordenados por `(title_normalized ASC, id ASC)`. |
| `TC-CAT-007` | `RF-003`, `RF-031`, `RN-017` | Películas: A (`"Acción en Dune"`, Sci-Fi, `IMAX`), B (`"Dunkerque"`, Bélico, `2D`), C (`"Dune 2: Córcega"`, Sci-Fi, `2D`) | Se consulta `q="accion"`, `q="corcega"`, `q="dun"&genre="Sci-Fi"` y `q="dun"&genre="Sci-Fi"&format="IMAX"` | Resultados exactos: `[A]`, `[C]`, `[A, C]` y `[A]` con plegado sin tildes y conjunción `AND`. |
| `TC-CAT-008` | `RF-005`, `RF-054`, `RN-001`, `RN-016` | Reloj en `t0`. Película `mov-1` tiene funciones: pasada, `starts_at == t0`, `CANCELADA`, agotada futura (`2026-12-01T23:30-05:00`) y disponible futura (`2026-12-02T00:30-05:00`) | Se consulta `listMovieShowtimes("mov-1", clock)` y con `date="2026-12-01"` | Sin fecha excluye pasada, `starts_at == t0` y cancelada; con `date="2026-12-01"` retorna únicamente la función del día `2026-12-01` en `America/Guayaquil`. |
| `TC-CAT-009` | `RF-008` | Función `sh-last` con 1 solo asiento disponible (`F7`) y `starts_at > now` | Sesión A retiene `F7`, se consulta `listMovieShowtimes`; luego A cancela la retención y se consulta de nuevo | Con retención activa: `availableSeats === 0` y `status === "AGOTADA"`. Tras cancelar (o expirar TTL): `availableSeats === 1` y `status === "DISPONIBLE"`. |

---

## 3. Casos TDD — Contratos HTTP de Route Handlers (API)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-CAT-010` | `RF-001`, `RC-002` | Dataset de `1000` películas activas | `GET /api/movies` (sin query params) | `200 OK`; `items.length === 12`; `pagination = { page: 1, pageSize: 12, totalItems: 1000, totalPages: 84 }`; payload sin comprimir `<= 32 KiB`. |
| `TC-CAT-011` | `RF-028`, `RF-053` | Dataset cargado | `GET /api/movies?page=0`, `?pageSize=25`, `?page=foo`, `?format=4DX`, `?q=<101 chars>` | `INVALID_PAGINATION` / `INVALID_CATALOG_FILTER` con `400 Bad Request` sin datos de películas ni trazas. |
| `TC-CAT-012` | `RF-029` | Dataset de `10` películas | `GET /api/movies?page=5&pageSize=12` y `GET /api/movies?q=no-existe-xyz` | Ambos devuelven `200 OK`, `items: []`, `totalItems` exacto (`10` y `0`). |
| `TC-CAT-013` | `RF-002` | Película activa `mov-001` (con póster) y `mov-noposter` (sin póster) | `GET /api/movies/mov-001` y `GET /api/movies/mov-noposter` | `200 OK` con `id`, `title`, `synopsis`, `genres`, `durationMinutes > 0`, `rating`, `formats`, `posterUrl` (nullable). |
| `TC-CAT-014` | `RF-030`, `RF-055` | `mov-inactiva` (`INACTIVA`), `mov-404`, `sh-404` | `GET /api/movies/mov-inactiva`, `GET /api/movies/mov-404`, `GET /api/movies/mov-404/showtimes`, `GET /api/showtimes/sh-404` | Responden `404 Not Found` con `MOVIE_NOT_FOUND` y `SHOWTIME_NOT_FOUND` respectivamente. |
| `TC-CAT-015` | `RC-014` | Dataset de `100` películas | `GET /api/movies?q=' OR 1=1 --&genre='; DROP TABLE movies; --` | `200 OK` con `items: []`; consulta posterior sigue devolviendo `totalItems === 100` (`0` errores `500`). |
| `TC-CAT-016` | `RF-007`, `RC-031` | Función `sh-001` en sala de 80 asientos (5 ocupados, 2 retenidos vigentes, 1 expirado) | `GET /api/showtimes/sh-001` | `200 OK`, `Cache-Control: no-store`, `currency: "USD"`, `timeZone: "America/Guayaquil"`, `capacity === 80`, `availableSeats === 73`. |
| `TC-CAT-023` | `RF-054` | Película activa `mov-001` | `GET /api/movies/mov-001/showtimes?date=2026-02-30` | Responde `400 Bad Request` con `error.code === "INVALID_DATE"`. |

---

## 4. Casos TDD — Interfaz y Flujo de Usuario (E2E Playwright)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-CAT-017` | `RF-001`, `RF-031`, `RF-047`, `RC-003`, `RC-022` | Catálogo con `1000` películas | Usuario abre `/` → avanza a página `2` → aplica `format=IMAX` | En carga inicial monta `<= 12` tarjetas `[data-testid="movie-card"]`; al aplicar `format=IMAX` la página se reinicia a `1` y todas las tarjetas incluyen `IMAX`. |
| `TC-CAT-018` | `RF-029`, `RF-045` | Catálogo cargado | Usuario busca `"titulo-inexistente-999"` | Renderiza estado vacío explícito y botón «Limpiar filtros»; al activarlo restaura la página `1`. |
| `TC-CAT-019` | `RF-004`, `RF-006`, `RF-044`, `RF-007`, `RF-060` | Película `mov-001` con una función disponible y otra agotada en dos fechas | Usuario abre `mov-001` → filtra fecha → verifica agotada deshabilitada → selecciona disponible | Navega al detalle, muestra precios en formato `$X.XX` y horario en `America/Guayaquil`, bloquea clic en agotada y abre mapa de sala en disponible. |
| `TC-CAT-020` | `RF-030`, `RF-046`, `RF-055` | Aplicación corriendo | Usuario navega directamente a `/movies/no-existe` y `/showtimes/no-existe` | Muestra aviso de recurso no disponible con enlace funcional «Volver a la cartelera» hacia `/`. |
| `TC-CAT-024` | `RF-002` | Película activa `mov-noposter` con `posterUrl: null` | Usuario abre `/movies/mov-noposter` | Renderiza marcador alternativo visible cuyo texto accesible coincide con el título de la película. |
