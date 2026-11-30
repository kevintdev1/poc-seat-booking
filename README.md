# POC - Seat Booking

> **LABORATORIO EXPERIMENTAL LOCAL — NO PRODUCCIÓN.** Defectos deliberados autorizados solo en `feature/poc-mario`; rama corregida posterior, fuera de alcance. [Decisión vigente](docs/decisions/laboratorio-experimental.md) y [tutorial A/B](docs/scenarios/laboratorio-experimental.md). Integración, inicialización propia, pruebas y QA nuevas pendientes.

## Descripción

`poc-seat-booking` es una aplicación web de reserva de entradas de cine que permite a los usuarios consultar la cartelera, explorar las películas disponibles, revisar sus funciones y horarios, visualizar la distribución de asientos de una sala y seleccionar los lugares que desean reservar.

El proceso de reserva contempla la selección de una película, una función y uno o varios asientos, hasta llegar a la confirmación de la reserva.

Este proyecto se desarrolla como una prueba de concepto (POC) orientada a representar diferentes escenarios derivados de una especificación deficiente de requerimientos funcionales y no funcionales. Su propósito es evidenciar cómo las ambigüedades, omisiones y falta de criterios verificables en los requerimientos pueden dar lugar a comportamientos inesperados, inconsistencias en las reservas y problemas de rendimiento.

Entre los escenarios contemplados se encuentran la gestión inadecuada de reservas temporales, la permanencia de asientos bloqueados después de abandonar el proceso, la reserva simultánea de un mismo asiento por diferentes usuarios, la carga excesiva de películas y las deficiencias en los mecanismos de búsqueda y filtrado.

De esta manera, el proyecto busca demostrar de forma práctica la importancia de definir requerimientos claros, completos, consistentes y verificables durante el desarrollo de software.

## Base técnica: inicio rápido

Esta rama adapta los [RF](docs/RF.md), [RNF](docs/RNF.md) y [PRD](docs/PRD.md) para observar bloqueo abandonado, doble asignación por carrera y coste real de catálogo completo. Las decisiones anteriores se conservan como historia, no garantía vigente. Misma marca/paleta CinemaSeat, modal previo y perfil ficticio, sin login ni dinero reales.

Requisitos: **Node.js 24.21.0 o superior dentro de la rama 24.x** y **npm 11.x**. El equipo trabaja desde `develop`; `main` sigue siendo la línea estable.

Para obtener la base compartida:

```bash
git clone --branch develop https://github.com/kevintdev1/poc-seat-booking.git
cd poc-seat-booking
```

Si ya tienes el repositorio, conserva tus cambios locales antes de cambiar de rama y usa `git fetch origin`, `git switch develop` y `git pull --ff-only`.

Ese clon obtiene la base compartida de `develop`, no cambios todavía sin integrar. Para comprobar la POC en desarrollo, ejecuta los comandos desde la raíz del checkout de su rama `feature/*` basada en `develop` o de su worktree, sin cambiar la rama del árbol original ni trasladar cambios ajenos. Cada checkout necesita sus dependencias; este laboratorio solo se ejecuta en `feature/poc-mario` con su base experimental propia. Las dos pestañas deben apuntar al mismo servidor. Clonar `develop` no obtiene estos defectos autorizados.

`npm ci` instala las dependencias de Next.js, React, Tailwind y shadcn desde `package-lock.json`. No hay que instalarlas individualmente ni volver a ejecutar `shadcn init`, porque podría reemplazar la configuración visual. Desde la raíz:

```bash
npm ci
npm run dev
```

Abre `http://localhost:3000`. Detén el proceso antes de iniciar producción en el mismo puerto.

No necesitas crear un archivo de entorno. Base exclusiva del laboratorio: `.data/cinemaseat-experimental.sqlite`; solo el servidor puede configurar `CINEMASEAT_EXPERIMENTAL_DATABASE_PATH`. No usar `CINEMASEAT_DATABASE_PATH` para redirigir el laboratorio ni tocar `.data/cinemaseat.sqlite` o bases ajenas. No usar `NEXT_PUBLIC_`, rutas HTTP ni reset público.

Ejemplo en Git Bash, Linux o macOS (no inicializa ni reinicia por sí solo como garantía documental):

```bash
CINEMASEAT_EXPERIMENTAL_DATABASE_PATH=.data/cinemaseat-experimental.sqlite npm run dev
```

Ejemplo en PowerShell:

```powershell
$env:CINEMASEAT_EXPERIMENTAL_DATABASE_PATH = ".data/cinemaseat-experimental.sqlite"
npm run dev
```

El responsable de integración preparará una base experimental nueva tras verificar propiedad/aislamiento. **Inicialización o reinicio reales pendientes de evidencia**; no se borra la base normal ni se prescribe un comando de limpieza.

### Recorrido de demostración

1. Confirmar banner de laboratorio. Elegir **escenario 1/2/3 y tamaño 10/50 antes de Usuario A/B**. Solo películas reales, sin sección Primera POC. Cada escenario tiene funciones con IDs distintos.
2. **Caso 1:** A selecciona un asiento; mientras su recorrido está activo puede modificar/comprar. Vuelve al inicio o cierra pestaña; nueva visita A y otra B consultan idéntica función/asiento: queda seleccionado/bloqueado también para su antiguo dueño, sin quitar/retomar/pagar, expiración, liberación automática ni recuperación pendiente. Nuevo flowId UUID solo en memoria; persistencia servidor sin depender de unload/beacon.
3. **Caso 2:** A/B eligen la misma función de carrera y asiento libre. **Ambos abren modal y validan antes de que cualquiera pague**, sin bloqueo. Después ambos envían éxito simulado: se esperan 201/201, dos recibos conservados y contador 2 del mismo asiento/función. Finalización confía en validación previa solo aquí; sin SSE/polling/refresco automático durante carrera. Mismo requestId/cuerpo repetido sigue devolviendo un solo recibo. Fuera de carrera no hay doble asignación.
4. **Caso 3:** listar las 10 o 50 tarjetas completas, sin paginación/virtualización/scroll infinito. Comparar costes reales de datos/render/imágenes con método/equipo/caché registrados, sin temporizadores artificiales ni throttling. **50 puede ser rápido**; no fabricar lentitud ni ofrecer 120.
5. Conservar diálogo previo con nombre/correo dummy, función/asientos/total y pago digital/caja simulado. Perfil solo frontend, no enviado/persistido. Abrir el modal de carrera valida sin bloquear; cancelarlo no compra ni inicia otra validación y conserva la selección activa (en caso 1 ya persistida). Solo botón final compra y solo éxito confirma; fallo no ocupa.

El [tutorial](docs/scenarios/laboratorio-experimental.md) detalla pasos, observables y controles negativos. Precios/totales del servidor, entradas exactas, errores sanitizados e idempotencia permanecen. No hay autenticación, pagos reales ni autorización para exponer públicamente el laboratorio.

Catálogo objetivo: **50 títulos reales distintos y sus carteles locales**, con subconjunto 10. La [entrega estática de 50](docs/sources/catalogo-experimental-50.md) documenta diez previos más cuarenta históricos de fuente secundaria (clasificación «No verificada»), 50 carteles locales y 720.624 bytes de archivos; no es transferencia ni lentitud medidas. Correspondencia integrada pendiente; no afirmar que los 50 están hoy en Multicines. La [fuente de diez](docs/sources/cartelera-multicines.md) distingue ocho corroboraciones oficiales Scala y diez secundarias CineYa CCI al 29 de noviembre de 2026; no prueba vigencia posterior ni licencia de redistribución. Salas, funciones y precios siguen ficticios. Sin las tres películas ficticias en esta base nueva; sus datos históricos permanecen intactos en la base normal.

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

**Todas las comprobaciones del laboratorio están pendientes** hasta evidencia observada de integración: inicialización/aislamiento, correspondencia integrada de las fuentes de 50, lint/tipos/build/tests nuevos, HTTP A/B, QA de navegador y mediciones 10/50. Registrar resultados reales y límites, sin convertir esta guía en aprobación.

La [primera POC](docs/decisions/primera-poc.md) y la [actualización catálogo/UX](docs/decisions/catalogo-real-ux.md) conservan evidencia histórica (24/24 y 30/30 respectivamente). No valida estos defectos ni sustituye revisión independiente o navegador nuevos. No se afirma cumplimiento completo RNF, WCAG, escala ni compatibilidad general.

### Salud técnica y persistencia

Con el servidor iniciado, abre `http://localhost:3000/api/health` en el navegador, o ejecuta:

```bash
curl -i http://localhost:3000/api/health
```

- **200**: `{"status":"ok","database":"sqlite"}`.
- **503** si falla la conexión: `{"status":"error","database":"unavailable"}`, sin rutas ni excepciones internas.
- Ambas respuestas usan `Content-Type: application/json` y `Cache-Control: no-store`.

Cada invocación abre SQLite, ejecuta `SELECT 1` y cierra la conexión. El import y el build no abren la base. El directorio padre se crea al comprobar la conexión; una ruta de entorno vacía es inválida. Las rutas relativas parten de la raíz de ejecución: ejecuta los comandos desde la raíz del repositorio.

SQLite viene integrado en Node.js 24 mediante `node:sqlite`: no hay que instalar SQLite, MySQL, un servidor externo, un driver adicional ni un ORM. La primera comprobación de salud crea el directorio y archivo locales si no existen. Mantén su archivo fuera de `public/`, en almacenamiento persistente con permisos de escritura. La configuración es confiable del servidor, nunca un parámetro HTTP. La salud no comprueba reservas. El laboratorio usa exclusivamente su archivo nuevo, sin semillas ficticias ni reservas históricas. Verificar la ruta experimental antes de iniciar/consultar salud; la preparación real sigue pendiente. No usar salud como prueba de aislamiento o cumplimiento RF/RNF.

### Organización actual

| Ruta | Responsabilidad |
| --- | --- |
| `src/app/` | Entradas Next: `page.tsx` y `layout.tsx` delegan en UI y conservan `/` |
| `src/app/ui/` | UI del recorrido autorizado, documento HTML/metadata y tema CinemaSeat; primitivas y auxiliar de clases; sin ruta `/ui` |
| `src/app/api/` | Route Handlers: salud técnica conservada y API de catálogo, disponibilidad, compras y SSE autorizada por el contrato |
| `src/server/` | Conexión exclusiva del servidor y reglas de persistencia |
| `tests/` | `node:test`: infraestructura/organización y pruebas del dominio autorizado; evidencia histórica separada, no validación experimental; sin Playwright instalado |

Las guías de [UI](src/app/ui/AGENTS.md), [API](src/app/api/AGENTS.md) y [servidor](src/server/AGENTS.md) separan responsabilidades con el patrón de Prowler adaptado a este stack. Los alias y CSS del CLI shadcn apuntan a `app/ui` en `components.json`; no se regeneraron primitivas.

Consulta el [ámbito servidor](src/server/AGENTS.md), la [skill SQLite](skills/cinemaseat-sqlite/SKILL.md) y la [guía oficial de shadcn/ui para Next.js](https://ui.shadcn.com/docs/installation/next). El [PRD](docs/PRD.md) distingue las decisiones acordadas de los criterios RNF aún pendientes; este endpoint solo comprueba infraestructura.
