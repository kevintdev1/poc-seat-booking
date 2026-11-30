# POC - Seat Booking

## Descripción

`poc-seat-booking` es una aplicación web de reserva de entradas de cine que permite a los usuarios consultar la cartelera, explorar las películas disponibles, revisar sus funciones y horarios, visualizar la distribución de asientos de una sala y seleccionar los lugares que desean reservar.

El proceso de reserva contempla la selección de una película, una función y uno o varios asientos, hasta llegar a la confirmación de la reserva.

Este proyecto se desarrolla como una prueba de concepto (POC) orientada a representar diferentes escenarios derivados de una especificación deficiente de requerimientos funcionales y no funcionales. Su propósito es evidenciar cómo las ambigüedades, omisiones y falta de criterios verificables en los requerimientos pueden dar lugar a comportamientos inesperados, inconsistencias en las reservas y problemas de rendimiento.

Entre los escenarios contemplados se encuentran la gestión inadecuada de reservas temporales, la permanencia de asientos bloqueados después de abandonar el proceso, la reserva simultánea de un mismo asiento por diferentes usuarios, la carga excesiva de películas y las deficiencias en los mecanismos de búsqueda y filtrado.

De esta manera, el proyecto busca demostrar de forma práctica la importancia de definir requerimientos claros, completos, consistentes y verificables durante el desarrollo de software.

## Base técnica: inicio rápido

La aplicación implementa el recorrido completo: cartelera → película y función → sala → selección de asientos → modalidad de pago → pago simulado → confirmación. Usa la paleta oscura y la tipografía de nuestra guía visual mediante las variables de shadcn. Los datos de demostración (5.000 películas ficticias, de las que 12 tienen funciones; 3 salas y funciones para 7 días) se crean solos en SQLite la primera vez que se abre la cartelera. `CINEMASEAT_CATALOG_SIZE` cambia el volumen de películas (ver [EP-03](docs/scenarios/ep-03-catalogo-sin-paginacion.md)).

Requisitos: **Node.js 24.21.0 o superior dentro de la rama 24.x** y **npm 11.x**. El equipo trabaja desde `develop`; `main` sigue siendo la línea estable.

Para obtener la base compartida:

```bash
git clone --branch develop https://github.com/kevintdev1/poc-seat-booking.git
cd poc-seat-booking
```

Si ya tienes el repositorio, conserva tus cambios locales antes de cambiar de rama y usa `git fetch origin`, `git switch develop` y `git pull --ff-only`.

`npm ci` instala las dependencias de Next.js, React, Tailwind y shadcn desde `package-lock.json`. No hay que instalarlas individualmente ni volver a ejecutar `shadcn init`, porque podría reemplazar la configuración visual. Desde la raíz:

```bash
npm ci
npm run dev
```

Abre `http://localhost:3000`. Detén el proceso antes de iniciar producción en el mismo puerto.

No necesitas crear ni copiar un archivo de entorno: el valor predeterminado es `.data/cinemaseat.sqlite`. Para otra ruta, define `CINEMASEAT_DATABASE_PATH` en el entorno del proceso, exclusivamente en el servidor; no uses el prefijo `NEXT_PUBLIC_` ni compartas configuración privada.

Ejemplo en Git Bash, Linux o macOS:

```bash
CINEMASEAT_DATABASE_PATH=.data/cinemaseat.sqlite npm run dev
```

Ejemplo en PowerShell:

```powershell
$env:CINEMASEAT_DATABASE_PATH = ".data/cinemaseat.sqlite"
npm run dev
```

### Comprobar y ejecutar producción

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm audit
npm start
```

Las pruebas HTTP requieren un build previo y usan archivos SQLite temporales aislados. `npm start` sirve ese build; `npm run dev` es la alternativa de desarrollo, no otro paso simultáneo.

### Checklist antes de cerrar la base

- [ ] Otra persona reproduce la instalación con `npm ci` en una copia limpia, usando Node.js 24.21 de la rama 24 y npm 11.
- [ ] En ese entorno ejecuta lint, tipos, build, pruebas y auditoría; registra resultados y cualquier hallazgo.
- [ ] Con el servidor iniciado, comprueba `/` (inicio CinemaSeat), `/ui` (404, carpeta interna) y `/api/health` (200 y JSON indicado abajo).
- [ ] Recorre la compra completa en el navegador: `/cartelera` → película → función → asientos → pago → confirmación, en móvil y escritorio, con teclado.
- [ ] Revisa dependencias y lockfile, configuración y aliases, y separación UI/API/servidor siguiendo [REVIEW.md](REVIEW.md).

Estas casillas son verificaciones pendientes de reproducción/revisión independiente, no resultados ya obtenidos. La aceptación actual incluye lint, tipos, build y 28 casos con `node:test`: 4 de salud e inicio, 3 de organización/guías/tema y 21 del recorrido (cartelera, catálogo masivo, funciones, asientos, reserva y pago); la auditoría previa de dependencias detectó cero vulnerabilidades, sin cambios posteriores de dependencias. Esto no garantiza ausencia de problemas.

Los resultados locales no sustituyen la reproducción en otro equipo ni la revisión de otra persona antes de integrar cambios. Las comprobaciones pendientes del checklist no se consideran realizadas por compartir el repositorio.

### Salud técnica y persistencia

Con el servidor iniciado, abre `http://localhost:3000/api/health` en el navegador, o ejecuta:

```bash
curl -i http://localhost:3000/api/health
```

- **200**: `{"status":"ok","database":"sqlite"}`.
- **503** si falla la conexión: `{"status":"error","database":"unavailable"}`, sin rutas ni excepciones internas.
- Ambas respuestas usan `Content-Type: application/json` y `Cache-Control: no-store`.

Cada invocación abre SQLite, ejecuta `SELECT 1` y cierra la conexión. El import y el build no abren la base. El directorio padre se crea al comprobar la conexión; una ruta de entorno vacía es inválida. Las rutas relativas parten de la raíz de ejecución: ejecuta los comandos desde la raíz del repositorio.

SQLite viene integrado en Node.js 24 mediante `node:sqlite`: no hay que instalar SQLite, MySQL, un servidor externo, un driver adicional ni un ORM. La primera comprobación de salud crea el directorio y archivo locales si no existen. Mantén su archivo fuera de `public/`, en almacenamiento persistente con permisos de escritura. La configuración es confiable del servidor, nunca un parámetro HTTP. La salud solo ejecuta `SELECT 1`; el esquema y los datos de demostración se crean en el primer acceso de negocio. Para empezar de cero, detén el servidor y borra `.data/cinemaseat.sqlite`.

### Organización actual

| Ruta | Responsabilidad |
| --- | --- |
| `src/app/` | Entradas Next: `page.tsx` y `layout.tsx` delegan en UI y conservan `/` |
| `src/app/ui/` | Pantallas del recorrido, documento HTML/metadata, tema CinemaSeat, componentes propios y primitivas `components/ui/`; sin ruta `/ui` |
| `src/app/api/` | Route Handlers: salud, mapa de asientos, bloqueos y reservas |
| `src/server/` | Conexión, esquema, datos de demostración y reglas de negocio, exclusivos del servidor |
| `tests/` | 28 casos con `node:test`: 4 de salud e inicio, 3 de organización/guías/tema y 21 del recorrido (cartelera, catálogo masivo, funciones, asientos, reserva y pago) |

Las guías de [UI](src/app/ui/AGENTS.md), [API](src/app/api/AGENTS.md) y [servidor](src/server/AGENTS.md) separan responsabilidades con el patrón de Prowler adaptado a este stack. Los alias y CSS del CLI shadcn apuntan a `app/ui` en `components.json`; no se regeneraron primitivas.

Consulta el [ámbito servidor](src/server/AGENTS.md), la [skill SQLite](skills/cinemaseat-sqlite/SKILL.md) y la [guía oficial de shadcn/ui para Next.js](https://ui.shadcn.com/docs/installation/next). Las decisiones funcionales tomadas están en [docs/decisions](docs/decisions/supuestos-ia.md); `/api/health` solo comprueba infraestructura.

## Escenarios didácticos

La [guía de demostración](docs/scenarios/README.md) reúne los 18 hallazgos, cómo reproducir cada uno y un guion para presentarlos. Para presentar, abre la [guía HTML con capturas](docs/presentacion/guia-cinemaseat.html) en el navegador.

| Escenario del propósito | Estado en la aplicación |
| --- | --- |
| Reserva simultánea del mismo asiento | **Reproducible**, acordado con el equipo: [EP-02](docs/scenarios/ep-02-seleccion-concurrente.md), `npm run ep02` |
| Asientos bloqueados tras abandonar | **Reproducible**: el bloqueo no caduca nunca y se ve como "ocupado"; "pago en caja" ocupa los asientos sin vencimiento: [EP-01](docs/scenarios/ep-01-abandono.md), `npm run ep01` |
| Gestión inadecuada de reservas temporales | **Reproducible**: no hay reserva temporal, solo bloqueos permanentes; las funciones se agotan sin ventas: [EP-01](docs/scenarios/ep-01-abandono.md), variante "abandonos acumulados" |
| Deficiencias de búsqueda y filtrado | Presente: buscar "orbita" no encuentra "Órbita cero" (`LIKE` de SQLite) |
| Carga excesiva de películas | **Reproducible**: 5.000 películas sin paginar y medición automática con `npm run ep03`: [EP-03](docs/scenarios/ep-03-catalogo-sin-paginacion.md) |
