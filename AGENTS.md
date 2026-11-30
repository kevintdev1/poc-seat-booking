# Guía del repositorio

> **LABORATORIO LOCAL, NO PRODUCCIÓN.** Solo `feature/poc-mario`: [decisión experimental vigente](docs/decisions/laboratorio-experimental.md) y [tutorial](docs/scenarios/laboratorio-experimental.md) prevalecen sobre garantías históricas incompatibles. Defectos autorizados y RF/RNF modificados expresamente; rama corregida posterior, fuera de alcance. No crearla ni publicar ahora.

## Cómo usar esta guía

- Esta guía raíz contiene las normas comunes. Lee el [README](README.md) para conocer el propósito y acuerda cualquier diferencia con el [PRD](docs/PRD.md) antes de cambiar el alcance.
- Antes de editar, lee los `AGENTS.md` del ámbito afectado: [entradas del router](src/app/AGENTS.md), [UI](src/app/ui/AGENTS.md), [API](src/app/api/AGENTS.md), [primitivas](src/app/ui/components/AGENTS.md), [servidor](src/server/AGENTS.md) y [pruebas](tests/AGENTS.md). Las instrucciones específicas prevalecen en su ámbito sin anular restricciones de seguridad ni instrucciones de mayor prioridad. No inventes carpetas para anticipar componentes.
- Sigue [CONTRIBUTING.md](CONTRIBUTING.md) para implementar y entregar, y [REVIEW.md](REVIEW.md) para revisar. Mantén cada cambio dentro del objetivo acordado y aclara las ambigüedades antes de decidir comportamientos.
- Escribe la documentación y las explicaciones en español. No incluyas secretos, credenciales ni datos personales; no introduzcas stack, dependencias o estructura técnica sin acuerdo.
- Toda interfaz nueva o modificada debe seguir la [guía visual de CinemaSeat](design/system.md) y su [referencia de componentes](design/visual-guide/01-componentes.html): paleta, tipografía, espaciado, estados y accesibilidad. Reutiliza los tokens de `src/app/ui/globals.css` y las primitivas shadcn; no inventes otro estilo. Los ejemplos visuales no sustituyen los requisitos funcionales.

## Skills disponibles bajo demanda

Las nueve skills disponibles son **instrucciones**, no paquetes instalados ni herramientas ejecutadas. Lee el `SKILL.md` completo solo cuando corresponda a la tarea. Procedencia y adaptaciones: [skills/SOURCES.md](skills/SOURCES.md).

### Skills genéricas para cualquier proyecto

| Skill | Descripción | Ruta |
| --- | --- | --- |
| `typescript` | Tipos y convenciones de TypeScript | [SKILL.md](skills/typescript/SKILL.md) |
| `nextjs-16` | App Router fullstack; Next.js 16 como referencia | [SKILL.md](skills/nextjs-16/SKILL.md) |
| `react-19` | Componentes e interacción React 19 | [SKILL.md](skills/react-19/SKILL.md) |
| `tailwind-4` | Estilos, tema y composición de clases | [SKILL.md](skills/tailwind-4/SKILL.md) |
| `frontend-design` | Dirección visual, tipografía y composición de interfaces | [SKILL.md](skills/frontend-design/SKILL.md) |
| `playwright` | Pruebas E2E y selectores de interfaz | [SKILL.md](skills/playwright/SKILL.md) |
| `cognitive-doc-design` | Documentación comprensible y revisable | [SKILL.md](skills/cognitive-doc-design/SKILL.md) |
| `skill-creator` | Contratos de instrucciones y mantenimiento de skills | [SKILL.md](skills/skill-creator/SKILL.md) |

Para shadcn/ui usa React/Tailwind y su [documentación oficial](https://ui.shadcn.com/docs/installation/next); no hay skill dedicada a shadcn/ui.

### Skills específicas de CinemaSeat disponibles

| Skill | Descripción | Ruta |
| --- | --- | --- |
| `cinemaseat-sqlite` | Conexión y persistencia SQLite exclusivas del servidor | [SKILL.md](skills/cinemaseat-sqlite/SKILL.md) |

### Auto-invoke skills

**Antes de realizar estas acciones, lee SIEMPRE primero la skill correspondiente completa.** Carga solo las que coincidan con la tarea, no todo el catálogo. Esta tabla es una instrucción de lectura, no automatización ni garantía de carga por un asistente.

| Acción | Skill |
| --- | --- |
| Crear o modificar TypeScript | `typescript` |
| Trabajar en rutas, Server Components, Server Actions o Route Handlers | `nextjs-16` |
| Crear o modificar componentes React | `react-19` |
| Estilizar con Tailwind CSS 4 | `tailwind-4` |
| Crear o replantear el diseño visual de un frontend o interfaz (UI) | `frontend-design` |
| Diseñar o modificar pruebas E2E | `playwright` |
| Crear o modificar documentación, guías o material de revisión | `cognitive-doc-design` |
| Crear o adaptar skills e instrucciones para agentes | `skill-creator` |
| Modificar conexiones, configuración o consultas SQLite de CinemaSeat | `cinemaseat-sqlite` |

Registra manualmente nuevas rutas, ámbitos y disparadores en este índice y las guías correspondientes. No existe `skill-sync`; los adaptadores locales no crean, descargan ni sincronizan skills.

---

## Panorama del proyecto

CinemaSeat es una POC educativa de reserva de entradas: cartelera, películas y funciones, distribución de salas, selección de asientos y confirmación de reservas o compra simulada. Busca mostrar las consecuencias de requisitos ambiguos, incompletos o no verificables: bloqueos persistentes, reservas concurrentes e inconsistencias o problemas de rendimiento.

No todo fallo es deliberado. Antes de reproducir, documentar o corregir un escenario didáctico, acuerda su intención y los criterios observables con el equipo.

| Referencia | Contenido |
| --- | --- |
| [README.md](README.md) | Propósito educativo |
| [docs/PRD.md](docs/PRD.md) | Alcance, stack, acuerdos y verificación pendiente |
| [docs/decisions/primera-poc.md](docs/decisions/primera-poc.md) | Autorización de primera POC, supuestos y contrato HTTP |
| [docs/RF.md](docs/RF.md) | Requisitos funcionales y reglas de negocio recibidos |
| [docs/RNF.md](docs/RNF.md) | Requisitos no funcionales recibidos |
| [design/system.md](design/system.md) | Guía visual propuesta: colores, tipografía, componentes y accesibilidad |
| [design/visual-guide/01-componentes.html](design/visual-guide/01-componentes.html) | Muestra visual interactiva; no aplicación ni reservas reales |

El laboratorio autoriza tres casos con funciones de IDs distintos: 1) selección persistida que tras abandono bloquea A/B incluido dueño anterior, sin TTL/liberación/recuperación; dueño activo sí opera, nueva visita usa flowId UUID solo en memoria; 2) validar sin bloqueo antes de confirmar, confiar en validación obsoleta al finalizar y conservar dos éxitos/recibos/contador del mismo asiento, sin SSE/polling en carrera; 3) todas las tarjetas 10/50 sin paginación/virtualización/infinite scroll, medición real sin fabricar lentitud ni garantizar que 50 sea lento. Elegir escenario/tamaño antes de A/B. Fuera de carrera no hay doble asignación; mantener mismo requestId/cuerpo idempotente, precios servidor, entradas exactas y errores sanitizados.

Base experimental nueva `.data/cinemaseat-experimental.sqlite`, entorno confiable solo servidor `CINEMASEAT_EXPERIMENTAL_DATABASE_PATH`. No usar/reiniciar/borrar base normal `.data/cinemaseat.sqlite` ni bases ajenas; no rutas HTTP ni reset/liberación públicos. Integración inicializará únicamente su base propia tras comprobar aislamiento; esta entrega no acredita que ya ocurrió.

Solo títulos reales distintos (10/50), sin tres ficticias ni sección Primera POC. Las [fuentes de diez](docs/sources/cartelera-multicines.md) no prueban vigencia posterior; [ampliación estática de 50 entregada](docs/sources/catalogo-experimental-50.md): diez previos más cuarenta históricos secundarios, clasificación «No verificada»; correspondencia integrada pendiente, no cartelera actual de Multicines. Excepción local a recursos externos: carteles reales atribuidos para este catálogo, sin logos ni otros activos, licencia de redistribución o publicación.

`src/app/ui` conserva marca, paleta/tokens/primitivas y modal previo con perfil ficticio solo frontend, no enviado ni persistido. Sin auth/pago reales. Entradas delegadas `app/page.tsx`/`layout.tsx`, `/` y `/api/health` conservados, sin ruta pública `/ui`. [Contrato experimental cerrado](src/app/api/cinema/experimental-contracts.ts): no ampliar campos/rutas fuera del acuerdo.

[Primera POC](docs/decisions/primera-poc.md) y [catálogo/UX](docs/decisions/catalogo-real-ux.md) son referencias históricas, no garantías actuales. Pruebas/QA/medición/inicialización nuevas pendientes: no presentar 30/30 anteriores como aprobación experimental.

La base instalada usa Next.js 16.4.6 App Router, React/React DOM 19.3.0, TypeScript 5.9.3 y Tailwind CSS 4.3.3 mediante `@tailwindcss/turbopack`. shadcn 4.23.1 incorpora 11 primitivas elegidas en 12 archivos (incluido `toggle`, requerido por `toggle-group`), con estilo `radix-nova`; no son pantallas de producto. SQLite usa el módulo integrado `node:sqlite` de Node.js 24, sin ORM. Las versiones y límites están en el [PRD](docs/PRD.md#9-stack-tecnológico-acordado); el despliegue sigue pendiente.

Next.js necesita su propio proceso servidor, sin Express separado. SQLite se usa solo desde el servidor, en runtime Node.js con archivos persistentes, nunca desde el navegador, Edge ni exportación estática. React Compiler no está configurado: no lo presupongas ni lo habilites sin acuerdo. Consulta los límites en el [PRD](docs/PRD.md#9-stack-tecnológico-acordado).

---

## Desarrollo

La rama actual desarrolla el laboratorio autorizado; la implementación integrada sigue pendiente de verificación. Revalida los comportamientos afectados al modificarla y distingue pruebas automatizadas de revisión en navegador. Requiere Node.js `^24.21.0` y npm `>=11 <12`. El [inicio rápido](README.md#base-técnica-inicio-rápido) explica ejecución, configuración por entorno del proceso y salud SQLite; no exige archivo de entorno. Para documentación, comprueba enlaces, rutas y coherencia.

| Comando desde la raíz | Finalidad |
| --- | --- |
| `npm run dev` / `npm start` | Servidor de desarrollo / producción (requiere build previo) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run build` | Build de producción |
| `npm test` | `node --test tests/*.test.mjs`: infraestructura, organización y dominio autorizado, después del build; reportar resultados observados |
| `bash skills/setup.sh --help` | Consultar la ayuda de los adaptadores; sin argumentos también muestra ayuda, sin crear enlaces |
| `bash skills/setup_test.sh` | Probar el script de adaptadores, no la aplicación; requiere Bash y el ejecutable `python` |

Consulta [skills/README.md](skills/README.md) antes de crear enlaces: detalla requisitos, precauciones con enlaces simbólicos y permisos en Windows. Los adaptadores generados son locales y no se incluyen en commits; esta entrega no los configura. Las pruebas actuales usan `node:test`, no Playwright: su SDK y navegadores no están instalados. Tener la skill no instala el runner ni autoriza UI.

---

## Guía de commits y pull requests

- Usa commits con la forma `<tipo>: <descripción>`; tipos habituales: `feat`, `fix`, `docs`, `test`, `refactor` y `chore`. Ejemplo: `docs: aclara la guía del repositorio`.
- `main` es la línea estable y `develop` la integración. Crea ramas `feature/*`, `fix/*`, `docs/*` o `chore/*` desde `develop` actualizada y abre sus PR hacia `develop`. No trabajes directamente en `main` ni en `develop`.
- La promoción estable se realiza mediante PR `develop` → `main`, con revisión del conjunto integrado. El flujo completo está en [CONTRIBUTING.md](CONTRIBUTING.md#flujo-de-trabajo).
- Usa la [plantilla de PR](.github/pull_request_template.md), enlaza la issue e incluye criterios comprobados, pasos reproducibles, resultados de las verificaciones aplicables y capturas si ayudan a verificar cambios visuales. Expón riesgos y límites; no declares pruebas que no ejecutaste.
- Cada PR requiere revisión de otra persona según [REVIEW.md](REVIEW.md). La persona autora responde por el resultado, incluso si usa IA; la autoría no sustituye la revisión ajena.

La inicialización se prepara en `chore/team-bootstrap` y se integra en `develop` para compartirla con el equipo. Usa `origin/develop` actualizada como base de las siguientes tareas; `main` conserva su función estable. La publicación de código no configura por sí sola protecciones de rama ni integración continua.
