# CinemaSeat API — reglas para agentes

> **Referencia de skills**: carga solo las correspondientes al cambio.
>
> - [Next.js 16](../../../skills/nextjs-16/SKILL.md): Route Handlers.
> - [TypeScript](../../../skills/typescript/SKILL.md): contratos y tipos.
> - [CinemaSeat SQLite](../../../skills/cinemaseat-sqlite/SKILL.md): acceso servidor y errores seguros.
>
> **Revisión**: [REVIEW.md](../../../REVIEW.md). Aplica la [guía raíz](../../../AGENTS.md) y el [ámbito servidor](../../server/AGENTS.md) al modificar persistencia.

## Auto-invoke Skills

Lee la skill completa ANTES de la acción.

| Acción | Skill |
| --- | --- |
| Crear o modificar Route Handlers o contratos HTTP | `nextjs-16` |
| Modificar TypeScript de la API | `typescript` |
| Cambiar comprobación, configuración o consultas SQLite | `cinemaseat-sqlite` |

## REGLAS CRÍTICAS — NO NEGOCIABLES

### Handlers y entradas
- Mantén adaptadores HTTP delgados; el acceso a datos pertenece a `src/server`, no al handler ni a la UI.
- Valida entradas no confiables en el servidor. No aceptes rutas de SQLite ni configuración privada desde parámetros HTTP.
- No inventes autenticación ni permisos. Las reglas de bloqueo (sin caducidad), reserva y pago están en [docs/decisions](../../../docs/decisions/supuestos-ia.md); no añadas otras. `server-only` no sustituye autorización.

### Runtime y errores
- SQLite requiere runtime `nodejs`, nunca Edge ni exportación estática.
- Conserva la salud dinámica, JSON y `Cache-Control: no-store`.
- Nunca devuelvas excepciones, trazas, rutas locales ni credenciales. Usa estados y cuerpos públicos explícitos.
- No instales Django, RLS, Celery, JSON:API, ORM ni validadores por imitar Prowler: esta API es Next.js con SQLite.

## ÁRBOLES DE DECISIÓN

| Necesidad | Lugar |
| --- | --- |
| Método HTTP, estado, cabeceras y cuerpo | `app/api/<recurso>/route.ts`, solo para rutas autorizadas |
| Apertura, consulta y cierre SQLite | [../../server/db.ts](../../server/db.ts) |
| Renderizado o primitivas | [../ui/](../ui/AGENTS.md) |
| Regla de negocio ambigua | Aclarar requisitos antes de implementarla |
| Nuevos errores, reintentos o concurrencia | Acordar comportamiento y pruebas; no añadir políticas implícitas |

## COMANDOS

Desde la raíz del repositorio:

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm run dev
```

Con un servidor iniciado, consulta `GET /api/health`. Las pruebas requieren el build y levantan sus propios servidores aislados; no necesitan uno manual.

## QA CHECKLIST

- [ ] Ruta y métodos existentes conservados; ninguna URL UI añadida por mover carpetas.
- [ ] Estados, JSON, cabeceras y errores comprobados por HTTP público.
- [ ] Pruebas con bases temporales propias; fallo sin filtraciones ni artefactos.
- [ ] No hay acceso SQLite en UI ni apertura durante imports/build.
- [ ] Lint, tipos, build y pruebas aplicables reportados con sus límites.

## NOMENCLATURA

| Elemento | Convención actual |
| --- | --- |
| Endpoint App Router | `<recurso>/route.ts`, exportaciones `GET`, etc. |
| Comprobación de infraestructura | `checkDatabaseConnection` en `src/server/db.ts` |
| Prueba pública de salud | [tests/health.test.mjs](../../../tests/health.test.mjs) |

## CONTRATOS HTTP

Las respuestas usan [http.ts](http.ts): JSON, `Cache-Control: no-store` y errores genéricos `{"error":"<código>"}`. Las claves JSON van en inglés; los códigos de error y estados de dominio, en español.

| Ruta | Método | Éxito | Errores |
| --- | --- | --- | --- |
| `/api/funciones/[id]/asientos` | GET | 200 `{showtimeId, seatsPerRow, seats[]}` | 404 `funcion_no_encontrada` |
| `/api/funciones/[id]/bloqueos` | POST `{seatId}` | 201 `{seatId}`, sin vencimiento (el bloqueo no caduca); crea la cookie de sesión si falta | 400 `solicitud_invalida`; 404 `funcion_no_encontrada`, `asiento_no_encontrado`; 409 `asiento_ocupado`, `funcion_no_disponible` |
| `/api/funciones/[id]/bloqueos?seatId=N` | DELETE | 204; sin `seatId` quita toda la selección propia. No libera asientos abandonados (EP-01) | 400 `solicitud_invalida` |
| `/api/reservas` | POST `{showtimeId, paymentMethod: "digital"\|"caja", simulatedResult?: "aprobado"\|"rechazado"}` | 201 `{code, status}` con `status` `confirmada` o `pago_rechazado`, tras 1,5 s de pago simulado | 400 `solicitud_invalida`; 404 `funcion_no_encontrada`; 409 `seleccion_vacia`, `proceso_abandonado` (salió del pago y volvió, EP-01), `funcion_no_disponible`. No hay conflicto por asiento ya vendido: no se vuelve a comprobar (EP-02) |

Salud técnica: [health/route.ts](health/route.ts).

| Resultado | Estado | JSON |
| --- | --- | --- |
| Conexión comprobada | 200 | `{"status":"ok","database":"sqlite"}` |
| Conexión no disponible | 503 | `{"status":"error","database":"unavailable"}` |

Ambos usan `Content-Type: application/json` y `Cache-Control: no-store`. No conviertas estos cuerpos a JSON:API ni afirmes requisitos funcionales cubiertos por una prueba de salud. Consulta el [ámbito de pruebas](../../../tests/AGENTS.md).

Estructura adaptada de [Prowler API/AGENTS.md](https://github.com/prowler-cloud/prowler/blob/master/api/AGENTS.md); sus modelos, serializers y políticas PostgreSQL no son reglas de CinemaSeat.
