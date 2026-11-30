# CinemaSeat servidor — reglas para agentes

> **Referencia de skills**: patrones aplicables al backend no HTTP.
>
> - [CinemaSeat SQLite](../../skills/cinemaseat-sqlite/SKILL.md): conexión y persistencia.
> - [TypeScript](../../skills/typescript/SKILL.md): funciones y contratos.
> - [Next.js 16](../../skills/nextjs-16/SKILL.md): fronteras servidor y runtime.
>
> **Revisión**: [REVIEW.md](../../REVIEW.md). Aplica también la [guía raíz](../../AGENTS.md).

## Auto-invoke Skills

Lee la skill completa ANTES de la acción.

| Acción | Skill |
| --- | --- |
| Modificar conexiones, configuración o consultas | `cinemaseat-sqlite` |
| Modificar código TypeScript | `typescript` |
| Cambiar consumidores o fronteras Next.js | `nextjs-16` |

## REGLAS CRÍTICAS — NO NEGOCIABLES

### Frontera de persistencia
- Conserva `import "server-only"` en el módulo de datos. No importes SQLite desde UI, componentes cliente ni utilidades compartidas.
- Usa `node:sqlite` con Node.js 24.21 de la rama 24; no instales un driver u ORM sin una tarea autorizada.
- Mantén archivos persistentes fuera de `public/` y de Git. La conexión recibe configuración confiable del proceso, nunca de HTTP.

### Ciclo de conexión
- Resuelve la configuración al invocar la función, no al importar ni durante el build.
- Rechaza configuración vacía. Abre bajo demanda y cierra en `finally`, también si falla la consulta.
- `checkDatabaseConnection` solo ejecuta `SELECT 1`, sin tablas ni escrituras. El acceso de negocio usa `withDatabase`, que crea el esquema y los datos de demostración en el primer uso.
- La ruta SQLite es dato runtime, no asset: conserva la anotación de trazado de Turbopack mientras corresponda a esa llamada. No amplíes exclusiones para ocultar errores.

### Datos, errores y cambios
- El esquema se versiona con `PRAGMA user_version` (versión 2). La única migración (v1 → v2) añade `seat_holds.status` (`seleccionado`, `en_pago`, `abandonado`); no añadas un sistema de migraciones. No añadas limpieza, borrados, WAL, reintentos ni políticas de concurrencia no acordadas.
- La falta de restricción única por función y asiento es deliberada: es el [escenario de reserva simultánea](../../docs/decisions/supuestos-ia.md). No la corrijas sin un acuerdo explícito.
- Parametriza todos los valores SQL; no interpoles entradas externas.
- No conviertas excepciones en respuestas HTTP aquí: el [adaptador API](../app/api/AGENTS.md) decide estado y cuerpo genérico.
- No registres secretos, rutas privadas o datos personales en mensajes públicos. No añadas archivos de entorno por eludir una denegación de permisos.

## ÁRBOLES DE DECISIÓN

| Necesidad | Decisión |
| --- | --- |
| Comprobar infraestructura actual | [checkDatabaseConnection en db.ts](db.ts), sin parámetros HTTP |
| Estado, cabeceras o serialización pública | [src/app/api](../app/api/AGENTS.md) |
| Vista o componente | [src/app/ui](../app/ui/AGENTS.md) |
| Nuevos datos persistentes o transacciones | Acordar esquema, invariantes y pruebas antes de escribir; registrar supuestos en [docs/decisions](../../docs/decisions/supuestos-ia.md) |
| Cambiar motor, despliegue o concurrencia | Explicitar impacto y decisiones; no asumirlas por la guía |

## DÓNDE VA EL CÓDIGO

| Archivo | Responsabilidad |
| --- | --- |
| [db.ts](db.ts) | Ruta configurada, salud (`checkDatabaseConnection`) y apertura de negocio (`withDatabase`) |
| [schema.ts](schema.ts) | Esquema, catálogo inicial y funciones de los próximos días |
| [demo-data.ts](demo-data.ts) | Películas, salas y horarios ficticios de demostración |
| [catalog.ts](catalog.ts) | Cartelera, búsqueda y ficha de película |
| [showtimes.ts](showtimes.ts) | Fechas, horarios, disponibilidad y detalle de función |
| [seats.ts](seats.ts) | Mapa de asientos, bloqueos sin caducidad, liberación manual y abandono al salir del pago (`visitPurchaseStep`, escenarios EP-01 y EP-02) |
| [reservations.ts](reservations.ts) | Resumen, pago simulado, reserva y confirmación (escenario de reserva simultánea) |
| [session.ts](session.ts) | Cookie anónima de sesión; solo se escribe desde Route Handlers |
| [domain.ts](domain.ts) | Constantes de dominio: tipos de asiento, precios, estados y métodos de pago |
| [audit.ts](audit.ts) | Registro `[cinemaseat]` con hora de bloqueos y pagos: evidencia de EP-01 y EP-02. Solo el prefijo de la sesión |
| [dates.ts](dates.ts) | Fechas locales del servidor en texto ordenable |

No crees capas de servicios, repositorios o modelos vacíos. La salud la consume [api/health/route.ts](../app/api/health/route.ts).

Configuración: `CINEMASEAT_DATABASE_PATH` del proceso; valor predeterminado `.data/cinemaseat.sqlite`, relativo al directorio de ejecución. `CINEMASEAT_CATALOG_SIZE` fija el volumen de películas (5.000 por defecto, de 1 a 50.000); solo añade películas, así que para bajar el volumen usa otra base. Ejecuta desde la raíz. No requiere plantilla de entorno; la configuración privada nunca usa prefijo `NEXT_PUBLIC_`.

## COMANDOS

Desde la raíz:

```bash
npm run lint
npm run typecheck
npm run build
npm test
```

Para una comprobación manual, inicia `npm run dev` y consulta `/api/health`; esa llamada puede crear el archivo local predeterminado. No la uses contra datos ajenos.

## QA CHECKLIST

- [ ] Imports/build no abren la base ni crean persistencia.
- [ ] Éxito repetido y fallo comprobados a través de la API real, sin mocks del helper privado.
- [ ] Casos con archivos temporales propios y limpieza garantizada.
- [ ] Cierre de conexión y frontera `server-only` conservados.
- [ ] Las reglas nuevas tienen supuestos documentados y no se cambió la base local para probar fallos.

Consulta el [ámbito de pruebas](../../tests/AGENTS.md). La separación skills/reglas/decisiones/comandos/QA sigue el patrón de [Prowler API](https://github.com/prowler-cloud/prowler/blob/master/api/AGENTS.md), adaptado a este módulo auxiliar: no es otro servidor HTTP.
