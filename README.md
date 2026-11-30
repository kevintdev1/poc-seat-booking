# POC - Seat Booking

## Descripción

`poc-seat-booking` es una aplicación web de reserva de entradas de cine que permite a los usuarios consultar la cartelera, explorar las películas disponibles, revisar sus funciones y horarios, visualizar la distribución de asientos de una sala y seleccionar los lugares que desean reservar.

El proceso de reserva contempla la selección de una película, una función y uno o varios asientos, hasta llegar a la confirmación de la reserva.

Este proyecto se desarrolla como una prueba de concepto (POC) orientada a representar diferentes escenarios derivados de una especificación deficiente de requerimientos funcionales y no funcionales. Su propósito es evidenciar cómo las ambigüedades, omisiones y falta de criterios verificables en los requerimientos pueden dar lugar a comportamientos inesperados, inconsistencias en las reservas y problemas de rendimiento.

Entre los escenarios contemplados se encuentran la gestión inadecuada de reservas temporales, la permanencia de asientos bloqueados después de abandonar el proceso, la reserva simultánea de un mismo asiento por diferentes usuarios, la carga excesiva de películas y las deficiencias en los mecanismos de búsqueda y filtrado.

De esta manera, el proyecto busca demostrar de forma práctica la importancia de definir requerimientos claros, completos, consistentes y verificables durante el desarrollo de software.

## Base técnica: inicio rápido

La primera POC autorizada amplía la bienvenida mínima a cartelera, funciones, asientos, resumen, pago simulado y confirmación, según los [RF](docs/RF.md), [RNF](docs/RNF.md) y [decisiones acordadas](docs/decisions/primera-poc.md). Conserva el tema CinemaSeat y las variables shadcn. **La primera POC quedó verificada en la base histórica `8bf131c`.** La actualización de catálogo y UX está acordada en [catálogo real y UX](docs/decisions/catalogo-real-ux.md), pero su integración y verificación siguen pendientes; la evidencia anterior no acredita la nueva versión. Esto no acredita cumplimiento completo de los RNF. No se introducen fallos didácticos deliberados.

Requisitos: **Node.js 24.21.0 o superior dentro de la rama 24.x** y **npm 11.x**. El equipo trabaja desde `develop`; `main` sigue siendo la línea estable.

Para obtener la base compartida:

```bash
git clone --branch develop https://github.com/kevintdev1/poc-seat-booking.git
cd poc-seat-booking
```

Si ya tienes el repositorio, conserva tus cambios locales antes de cambiar de rama y usa `git fetch origin`, `git switch develop` y `git pull --ff-only`.

Ese clon obtiene la base compartida de `develop`, no cambios todavía sin integrar. Para comprobar la POC en desarrollo, ejecuta los comandos desde la raíz del checkout de su rama `feature/*` basada en `develop` o de su worktree, sin cambiar la rama del árbol original ni trasladar cambios ajenos. Cada checkout necesita sus dependencias y usa su propia base predeterminada; las dos pestañas de la demo deben apuntar al mismo servidor.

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

### Recorrido de demostración

1. En `/`, pulsa **Comenzar demostración** y elige **Usuario A**; su nombre debe quedar visible. Abre otra pestaña de la misma dirección y elige **Usuario B**. No hay login: cada pestaña mantiene identidad y selección independientes, con servidor y SQLite compartidos.
2. Consulta cartelera, película y función; elige asientos y revisa resumen y total antes de pagar. La selección se conserva al navegar y durante el pago, pero no bloquea asientos para otra pestaña: no hay exclusividad, TTL ni limpieza por abandono, ni garantía tras recargar/cerrar.
3. Prueba **digital** y **caja**, ambas simuladas, con resultado controlable de éxito o fallo. La actualización acordada añade un diálogo **antes de enviar**: nombre/correo ficticios A/B, función, asientos y total precargados; cancelar/cerrar conserva la selección y no envía ni escribe nada. Solo el botón final envía la compra; solo el éxito del servidor confirma y ocupa todos los asientos atómicamente. El fallo permite corregir/reintentar sin reserva. Este nuevo diálogo está pendiente de verificación integrada.
4. En ambas pestañas, selecciona un mismo asiento y confirma primero en una. La otra debe recibir disponibilidad por SSE y, si intenta comprarlo, un conflicto **409**, sin reserva parcial; debe poder revisar/corregir. La desconexión debe avisarse y la suscripción reconectarse, sin promesa de latencia máxima.

Errores de entrada, recurso inexistente, pago fallido o servicio no disponible deben mostrarse de forma comprensible y sin detalles internos. Una respuesta perdida no prueba que la compra falló: el reenvío idéntico conserva la misma clave de solicitud, según el contrato enlazado.

Las funciones de ejemplo son del **15 y 16 de junio de 2030**, sin caducidad según el reloj del equipo. El catálogo acordado añade diez películas reales con metadatos y carteles atribuidos a una fuente pública, conservando las tres películas ficticias originales y sus identificadores/reservas. La API debe ofrecer las trece; la UI presenta las originales como catálogo secundario. La [procedencia documentada](docs/sources/cartelera-multicines.md) corresponde al 29 de noviembre de 2026: ocho títulos corroborados en el DOM oficial de Scala y los diez en CineYa CCI. Godzilla Minus Zero y Quiero Tu Sexo solo tienen respaldo secundario, con clasificación «No verificada». No se afirma cartelera oficial completa ni vigencia posterior. Usuarios, salas, funciones y precios siguen siendo ficticios: no uses datos personales, bancarios ni dinero real. Las tarifas de ejemplo son USD 8,00 estándar/11,00 premium en 2D y USD 10,00/13,00 en 3D; son precios de demostración, no tarifas de Multicines ni políticas comerciales. No hay autenticación real ni autorización para exponer esta demo públicamente.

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

Estas casillas son verificaciones pendientes de reproducción/revisión independiente, no resultados ya obtenidos. **Evidencia histórica de la primera POC (`8bf131c`), no validación de catálogo/UX nuevos:** la base anterior tenía siete pruebas de infraestructura/organización. En la POC implementada se observaron lint, tipos y build con salida 0, y **24/24 pruebas aprobadas, sin omisiones**. La verificación independiente reprodujo las 20 pruebas funcionales/estructurales anteriores y las dos guardas de alcance de lint; las otras dos pruebas fijan los títulos breves. Hay evidencia HTTP de validación, pago fallido sin ocupación, repetición segura, carrera sin reserva parcial y SSE inicial/actualización/reconexión/cierre. En Edge headless 158 se comprobó el recorrido principal, A/B independiente, selección conservada/conflicto, pagos digital/caja con fallo/éxito, reenvío con la misma clave tras respuesta perdida y actualizaciones SSE. Se revisaron escritorio (1440 px), móvil (375 px) y texto al 200 %, sin desbordamiento de página ni excepciones JavaScript. **También se comprobó el recorrido completo solo con teclado y la reconexión automática tras abrir SSE sin conexión, conservando la selección y recibiendo el estado actualizado.** La auditoría histórica de dependencias no equivale a una auditoría de seguridad actual. No hay criterios cuantitativos de carga/latencia ni matriz concreta de navegadores acordados; no se afirma escalabilidad, cobertura multinavegador, WCAG ni cumplimiento completo RNF.

El lint final terminó sin errores y con 15 advertencias en scripts privados de QA, no en el código de la aplicación. Se corrigió un intento previo que analizaba extensiones de perfiles de navegador generados; las reglas de `src/` y `tests/` siguen activas y se comprobaron mediante la CLI pública.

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

SQLite viene integrado en Node.js 24 mediante `node:sqlite`: no hay que instalar SQLite, MySQL, un servidor externo, un driver adicional ni un ORM. La primera comprobación de salud crea el directorio y archivo locales si no existen. Mantén su archivo fuera de `public/`, en almacenamiento persistente con permisos de escritura. La configuración es confiable del servidor, nunca un parámetro HTTP. La salud no comprueba reservas. La primera POC incluye esquema, datos iniciales ficticios y reservas confirmadas; la actualización acordada incorpora diez películas reales sin sustituir esos registros, según las decisiones enlazadas; las comprobaciones HTTP y la revisión acotada en Edge no garantizan todos los RNF.

### Organización actual

| Ruta | Responsabilidad |
| --- | --- |
| `src/app/` | Entradas Next: `page.tsx` y `layout.tsx` delegan en UI y conservan `/` |
| `src/app/ui/` | UI del recorrido autorizado, documento HTML/metadata y tema CinemaSeat; primitivas y auxiliar de clases; sin ruta `/ui` |
| `src/app/api/` | Route Handlers: salud técnica conservada y API de catálogo, disponibilidad, compras y SSE autorizada por el contrato |
| `src/server/` | Conexión exclusiva del servidor y reglas de persistencia |
| `tests/` | `node:test`: infraestructura/organización y pruebas del dominio autorizado; 24/24 aprobadas en la comprobación histórica de primera POC, no evidencia de la actualización; sin Playwright instalado |

Las guías de [UI](src/app/ui/AGENTS.md), [API](src/app/api/AGENTS.md) y [servidor](src/server/AGENTS.md) separan responsabilidades con el patrón de Prowler adaptado a este stack. Los alias y CSS del CLI shadcn apuntan a `app/ui` en `components.json`; no se regeneraron primitivas.

Consulta el [ámbito servidor](src/server/AGENTS.md), la [skill SQLite](skills/cinemaseat-sqlite/SKILL.md) y la [guía oficial de shadcn/ui para Next.js](https://ui.shadcn.com/docs/installation/next). El [PRD](docs/PRD.md) distingue las decisiones acordadas de los criterios RNF aún pendientes; este endpoint solo comprueba infraestructura.
