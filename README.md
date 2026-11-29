# POC - Seat Booking

## Descripción

`poc-seat-booking` es una aplicación web de reserva de entradas de cine que permite a los usuarios consultar la cartelera, explorar las películas disponibles, revisar sus funciones y horarios, visualizar la distribución de asientos de una sala y seleccionar los lugares que desean reservar.

El proceso de reserva contempla la selección de una película, una función y uno o varios asientos, hasta llegar a la confirmación de la reserva.

Este proyecto se desarrolla como una prueba de concepto (POC) orientada a representar diferentes escenarios derivados de una especificación deficiente de requerimientos funcionales y no funcionales. Su propósito es evidenciar cómo las ambigüedades, omisiones y falta de criterios verificables en los requerimientos pueden dar lugar a comportamientos inesperados, inconsistencias en las reservas y problemas de rendimiento.

Entre los escenarios contemplados se encuentran la gestión inadecuada de reservas temporales, la permanencia de asientos bloqueados después de abandonar el proceso, la reserva simultánea de un mismo asiento por diferentes usuarios, la carga excesiva de películas y las deficiencias en los mecanismos de búsqueda y filtrado.

De esta manera, el proyecto busca demostrar de forma práctica la importancia de definir requerimientos claros, completos, consistentes y verificables durante el desarrollo de software.

## Base técnica: inicio rápido

La base conecta SQLite e incluye un inicio mínimo de CinemaSeat con la paleta oscura y tipografía de nuestra guía visual, aplicadas mediante las variables de shadcn. La bienvenida y su enlace interno «Conoce el proyecto» no implementan cartelera ni reservas.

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
- [ ] Revisa dependencias y lockfile, configuración y aliases, y separación UI/API/servidor siguiendo [REVIEW.md](REVIEW.md).

Estas casillas son verificaciones pendientes de reproducción/revisión independiente, no resultados ya obtenidos. La aceptación actual incluye lint, tipos, build y siete pruebas; la auditoría previa de dependencias detectó cero vulnerabilidades, sin cambios posteriores de dependencias. Esto no garantiza ausencia de problemas.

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

SQLite viene integrado en Node.js 24 mediante `node:sqlite`: no hay que instalar SQLite, MySQL, un servidor externo, un driver adicional ni un ORM. La primera comprobación de salud crea el directorio y archivo locales si no existen. Mantén su archivo fuera de `public/`, en almacenamiento persistente con permisos de escritura. La configuración es confiable del servidor, nunca un parámetro HTTP. No hay esquema, tablas de reservas, migraciones ni datos iniciales todavía.

### Organización actual

| Ruta | Responsabilidad |
| --- | --- |
| `src/app/` | Entradas Next: `page.tsx` y `layout.tsx` delegan en UI y conservan `/` |
| `src/app/ui/` | Inicio mínimo, documento HTML/metadata y tema CinemaSeat en CSS; `components/ui/` y auxiliar `lib/utils.ts`; sin reservas ni ruta `/ui` |
| `src/app/api/` | Route Handlers; salud técnica en `health/route.ts`, sin cambios de URL |
| `src/server/` | Conexión exclusiva del servidor y reglas de persistencia |
| `tests/` | Cuatro casos HTTP (incluidas raíz/metadata y `/ui` no público) y tres de organización/guías/tema |

Las guías de [UI](src/app/ui/AGENTS.md), [API](src/app/api/AGENTS.md) y [servidor](src/server/AGENTS.md) separan responsabilidades con el patrón de Prowler adaptado a este stack. Los alias y CSS del CLI shadcn apuntan a `app/ui` en `components.json`; no se regeneraron primitivas.

Consulta el [ámbito servidor](src/server/AGENTS.md), la [skill SQLite](skills/cinemaseat-sqlite/SKILL.md) y la [guía oficial de shadcn/ui para Next.js](https://ui.shadcn.com/docs/installation/next). Las decisiones funcionales siguen pendientes según el [PRD](docs/PRD.md); este endpoint solo comprueba infraestructura.
