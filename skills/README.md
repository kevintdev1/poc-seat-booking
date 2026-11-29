# Skills y adaptadores locales

Esta guía explica cómo usar las **nueve skills reales** del repositorio y conectarlas opcionalmente a un asistente local. Son instrucciones, no dependencias de software instaladas. El stack acordado se describe en el [PRD](../docs/PRD.md#9-stack-tecnológico-acordado); configurar adaptadores no instala herramientas ni crea la aplicación. Consulta [procedencia y adaptaciones](SOURCES.md).

## Ruta rápida para una persona nueva

1. Clona el repositorio y lee el [README](../README.md), [AGENTS.md](../AGENTS.md) y [CONTRIBUTING.md](../CONTRIBUTING.md).
2. Consulta `bash skills/setup.sh --help` desde la raíz y revisa los requisitos de esta guía.
3. Configura una vez el asistente elegido, por ejemplo con `bash skills/setup.sh --claude`, si lo utilizas y puedes crear enlaces reales.
4. Reinicia el asistente para que vuelva a descubrir sus instrucciones. Confirma qué archivos leyó; el setup no garantiza su ejecución.
5. En cada tarea, lee las instrucciones del ámbito y solo las skills reales que correspondan.

**No necesitas ejecutar setup por tarea ni por cada skill nueva recibida con `git pull`:** los adaptadores apuntan a la carpeta compartida. Vuelve a ejecutarlo si incorporas otro asistente o nuevos ámbitos con `AGENTS.md` que necesiten adaptadores. Si mueves el clon, revisa los enlaces absolutos antes de reconfigurar; el script no reemplaza enlaces distintos.

## Qué es una skill y qué hace cada pieza

Una skill es un conjunto de **instrucciones especializadas** para una tarea recurrente: reglas, procedimiento, comprobaciones y referencias en un `SKILL.md`. No es una dependencia de la aplicación ni instala herramientas por sí misma.

| Pieza | Responsabilidad |
| --- | --- |
| Git | Comparte las skills y sus cambios con el equipo mediante commits, PR y `pull` |
| `skills/setup.sh` | Conecta el asistente local con `skills/` y las instrucciones existentes mediante enlaces |
| `AGENTS.md` | Indica qué instrucciones leer, en qué ámbito y ante qué tarea |
| `skills/<nombre>/SKILL.md` | Describe cómo realizar una tarea especializada cuando exista esa skill |

Las guías generales siguen en `AGENTS.md`, `CONTRIBUTING.md` y `REVIEW.md`; una skill no necesita duplicarlas.

## Configurar adaptadores

Requiere **Bash** (Git Bash, WSL, Linux o macOS) y capacidad de crear enlaces simbólicos reales en el sistema de archivos. Python solo se requiere para las pruebas, no para el setup. Estos requisitos no afirman validación en todos los entornos.

Elige explícitamente una opción desde la raíz:

| Comando | Destinos locales |
| --- | --- |
| `bash skills/setup.sh --claude` | `.claude/skills` y `CLAUDE.md` → `AGENTS.md` en cada ámbito descubierto |
| `bash skills/setup.sh --gemini` | `.gemini/skills` y `GEMINI.md` → `AGENTS.md` en cada ámbito descubierto |
| `bash skills/setup.sh --codex` | `.agents/skills` y compatibilidad heredada `.codex/skills`; Codex lee `AGENTS.md` nativamente |
| `bash skills/setup.sh --copilot` | `.github/copilot-instructions.md` → `AGENTS.md`, solo en la raíz |
| `bash skills/setup.sh --all` | Todos los adaptadores anteriores |
| `bash skills/setup.sh --help` | Ayuda, sin crear enlaces |

Sin argumentos, `bash skills/setup.sh` también muestra ayuda y no crea enlaces. Puedes combinar opciones, por ejemplo `bash skills/setup.sh --claude --codex`. **No hay menú interactivo.**

Los directorios de skills enlazan a la carpeta `skills` del repositorio. Los enlaces usan rutas locales absolutas: no son portables a otra ubicación o máquina y **no deben incluirse en commits**. El script no modifica `.gitignore`; revisa el estado de Git y excluye los adaptadores de la entrega.

### Ámbitos y seguridad

- Descubre los ámbitos mediante sus `AGENTS.md`, sin seguir directorios de ámbito que sean enlaces simbólicos.
- Omite `.git`, `node_modules`, `.venv`, `skills` y los directorios de adaptadores de herramientas.
- Comprueba colisiones antes de escribir: no sobrescribe archivos o directorios reales ni enlaces que apunten a un destino diferente. Los enlaces ya correctos se conservan.
- Ante una colisión, detente e inspecciona el destino; el script no elimina ni reemplaza contenido para resolverla.
- Si falla la creación de un enlace después de iniciar las escrituras, pueden quedar enlaces parciales. No hay borrado de reversión; inspecciona el estado antes de volver a ejecutar.

Los ámbitos reales son [app](../src/app/AGENTS.md), [UI](../src/app/ui/AGENTS.md), [API](../src/app/api/AGENTS.md), [primitivas](../src/app/ui/components/AGENTS.md), [servidor](../src/server/AGENTS.md) y [pruebas](../tests/AGENTS.md). Sus instrucciones específicas prevalecen dentro del ámbito sin anular seguridad ni normas superiores. El setup no crea componentes ni instrucciones de ámbito, ni descarga o sincroniza skills; esta entrega no configura adaptadores. No se copian scripts de Prowler; los adaptadores enlazan el contenido local existente.

### Windows y Git Bash

Git Bash necesita permisos para crear enlaces simbólicos reales de Windows, por ejemplo mediante el modo de desarrollador o permisos adecuados, según la configuración del sistema. El script exige enlaces nativos en modo estricto; no sustituye los enlaces por copias ni cambia permisos automáticamente.

Si aparece `Operation not permitted` o `WinError 1314`, la configuración no se completó: revisa con el responsable del entorno los permisos necesarios. No interpretes ese error como una instalación correcta ni como motivo para omitir pruebas.

## Cómo usar una skill real bajo demanda

Lee los `AGENTS.md` aplicables y el `SKILL.md` completo que coincida con la tarea antes de trabajar. Por ejemplo, puedes pedir al asistente lo siguiente (instrucción, no comando de terminal):

```text
Lee skills/nextjs-16/SKILL.md
```

Aplica sus reglas y registra las comprobaciones realmente ejecutadas. Si una skill falta o contradice el alcance acordado, declara la limitación y aclárala con el equipo. No necesitas ejecutar setup para copiar, leer o incorporar una skill; los adaptadores solo facilitan su descubrimiento.

## Skills disponibles: catálogo real

Los nueve archivos enlazados existen. Sus ámbitos y disparadores se registran también en [AGENTS.md](../AGENTS.md#skills-disponibles-bajo-demanda). Carga solo los que correspondan; una skill disponible no implica que su runner o dependencia esté instalado.

### Generales, reutilizables entre proyectos

| Skill | Propósito y ámbito | Disparador |
| --- | --- | --- |
| [typescript](typescript/SKILL.md) | Tipos y convenciones de TypeScript | Crear o modificar TypeScript |
| [nextjs-16](nextjs-16/SKILL.md) | App Router fullstack; Next.js 16 como referencia | Rutas, Server Components, Actions o Route Handlers |
| [react-19](react-19/SKILL.md) | Componentes e interacción React 19 | Crear o modificar componentes React |
| [tailwind-4](tailwind-4/SKILL.md) | Estilos, tema y composición de clases | Estilizar con Tailwind CSS 4 |
| [frontend-design](frontend-design/SKILL.md) | Dirección visual, tipografía y composición de interfaces | Crear o replantear el diseño visual de un frontend o interfaz (UI) |

React Compiler no está configurado; la skill React condiciona sus reglas de memoización a la configuración real. La base instalada usa Next.js 16.4.6; las versiones se registran en el [PRD](../docs/PRD.md#9-stack-tecnológico-acordado). Para shadcn/ui se usan React/Tailwind y la [documentación oficial](https://ui.shadcn.com/docs/installation/next), sin skill dedicada. La autorización actual cubre tema CinemaSeat e inicio mínimo; no implica flujos de negocio. Mantén el resto de las propuestas fuera de la aplicación hasta autorizarlas.

### Pruebas

| Skill | Propósito y ámbito | Disparador |
| --- | --- | --- |
| [playwright](playwright/SKILL.md) | E2E y selectores de interfaz | Diseñar o modificar pruebas E2E; su ejecución requiere aplicación y herramientas |

Las pruebas actuales son cuatro casos públicos HTTP y tres de organización/guías/tema con `node:test` integrado en Node.js 24; requieren build previo, como indica el [README](../README.md#comprobar-y-ejecutar-producción). No están instalados el SDK ni los navegadores de Playwright. La skill disponible no equivale a un runner configurado.

### SQLite de CinemaSeat

| Skill | Propósito y ámbito | Disparador |
| --- | --- | --- |
| [cinemaseat-sqlite](cinemaseat-sqlite/SKILL.md) | `node:sqlite`, conexión exclusiva del servidor y persistencia técnica | Modificar conexiones, configuración o consultas SQLite de CinemaSeat |

Esta skill propia usa `metadata.author: CinemaSeat` como identificador del proyecto y `license: NOASSERTION`: no concede licencia ni atribuye autoría a upstream. Véase [SOURCES.md](SOURCES.md).

### Flujo de trabajo

| Skill | Propósito y ámbito | Disparador |
| --- | --- | --- |
| [cognitive-doc-design](cognitive-doc-design/SKILL.md) | Documentación comprensible y revisable | Crear o modificar documentación, guías o material de revisión |

### Meta: mantenimiento de skills

| Skill | Propósito y ámbito | Disparador |
| --- | --- | --- |
| [skill-creator](skill-creator/SKILL.md) | Contratos de instrucciones para agentes | Crear o adaptar skills e instrucciones para agentes |

## Estructura actual y ampliaciones

```text
skills/
├── README.md
├── SOURCES.md
├── setup.sh
├── setup_test.sh
├── typescript/SKILL.md
├── react-19/SKILL.md
├── tailwind-4/SKILL.md
├── playwright/SKILL.md
├── cognitive-doc-design/SKILL.md
├── cinemaseat-sqlite/SKILL.md
├── frontend-design/
│   ├── SKILL.md
│   └── LICENSE.txt
├── skill-creator/
│   ├── SKILL.md
│   └── references/skill-style-guide.md
└── nextjs-16/
    ├── SKILL.md
    └── references/app-router.md
```

Para nuevas skills usa `skills/<nombre>/SKILL.md`; añade `references/` o `assets/` solo si requieren documentación de apoyo o recursos. No crees carpetas vacías para completar una plantilla.

## Por qué registrar disparadores «auto-invoke»

Una tabla acción → skill ayuda a reconocer cuándo leer instrucciones especializadas sin memorizar todo el catálogo. Es una instrucción para la persona o el asistente, **no automatización de ejecución ni garantía de que se haya leído**.

La tabla de skills reales en `AGENTS.md` indica qué leer ante tareas coincidentes. El catálogo solo incluye skills que ya tienen `SKILL.md`; las futuras incorporaciones se acuerdan antes de registrarlas. Al incorporar o adaptar una skill, registra manualmente su ruta, ámbito y acción disparadora en el índice raíz y en los `AGENTS.md` de ámbitos reales que correspondan. No inventes ámbitos para completar tablas.

No hay script `skill-sync` ni herramienta instalada para sincronizar metadatos con esas tablas. Cambiar metadatos no actualiza `AGENTS.md`: hay que revisar ambos manualmente.

## Crear y compartir una nueva skill

1. Acuerda en una issue el problema recurrente, alcance y criterios verificables; comprueba que no duplique una guía existente.
2. Parte de `develop` actualizada y crea una rama como `chore/add-<nombre>-skill`, siguiendo [CONTRIBUTING.md](../CONTRIBUTING.md). `develop` existe localmente, pero su publicación y las protecciones siguen pendientes de acuerdo; confirma disponibilidad antes de usarla como base remota.
3. Lee [skill-creator](skill-creator/SKILL.md) y [su guía de estilo local](skill-creator/references/skill-style-guide.md). Crea `skills/<nombre>/SKILL.md` con instrucciones acotadas y referencias necesarias. No añadas stack, dependencias ni comportamientos del producto sin acuerdo; documenta origen, licencia y adaptaciones en [SOURCES.md](SOURCES.md).
4. Registra manualmente la ruta real y disparadores en el índice raíz de `AGENTS.md`, los ámbitos reales afectados y el catálogo de este README. Sustituye solo los marcadores que ya tengan contenido real.
5. Comprueba enlaces, claridad y coherencia. Si cambias también el setup, ejecuta sus pruebas en el entorno objetivo y aporta evidencia.
6. Abre un PR hacia `develop` y pide revisión a otra persona según [REVIEW.md](../REVIEW.md).
7. Tras integrarlo, el resto del equipo recibe la skill con `git pull`; reinicia o recarga su asistente para redescubrir instrucciones según la herramienta.

Añadir otra skill no requiere repetir setup: el enlace a `skills/` ya incluye su contenido. Sí puede requerirlo añadir otro asistente o nuevos ámbitos que necesiten enlaces de instrucciones.

### Ejemplo mínimo de `SKILL.md`

Solo una plantilla dentro de este bloque; no representa una skill instalada:

```markdown
---
name: nombre-de-la-skill
description: "Trigger: tarea recurrente acordada. Aplica el procedimiento dentro del alcance definido."
license: <licencia-verificada>
metadata:
  author: <autor-verificado>
  version: "1.0"
---

## Activation Contract
Carga esta skill ante la tarea recurrente acordada.

## Hard Rules
- Trabaja solo dentro del alcance acordado.
- Expón dudas antes de elegir comportamientos nuevos.

## Decision Gates
- Si falta una decisión funcional, aclárala antes de implementar.

## Execution Steps
1. Lee las instrucciones del ámbito y los criterios de aceptación.
2. Realiza el cambio mínimo y comprueba esos criterios.

## Output Contract
Informa archivos afectados, comprobaciones y limitaciones verificables.
```

`name` identifica la skill y `description` resume su utilidad y disparador en una sola línea entre comillas. Sustituye los marcadores de autor/licencia por datos verificados antes de publicar; conserva la atribución de las importaciones, sin asignar su licencia a todo el proyecto. Añade una sección `References` con enlaces locales si se requiere apoyo. Si el equipo adopta campos como `scope` o `auto_invoke`, son **convenciones opcionales y manuales**, no funciones de este setup.

## Principios de escritura

- Una finalidad por skill: reglas concretas y procedimiento breve, no un manual completo.
- Explica cuándo aplicarla y cómo comprobar el resultado; evita promesas sin evidencia.
- Mantén lo esencial en `SKILL.md` y amplía mediante referencias bajo demanda.
- Enlaza las guías compartidas en vez de copiarlas; usa rutas reales al publicar.
- Mantén las guías del proyecto en español; las skills importadas pueden conservar su inglés original. Distingue ejemplos de capacidades disponibles y no incluyas secretos ni datos personales.

## Comprobar los scripts

```bash
bash skills/setup_test.sh
```

El runner requiere **Bash y el ejecutable `python`**. Si tu sistema solo ofrece `python3`, prepara explícitamente un ejecutable `python` accesible antes de ejecutarlo; el script no modifica dependencias ni instala Python.

Las pruebas usan fixtures aislados en el directorio temporal del sistema operativo; no configuran asistentes en el repositorio real. Necesitan crear enlaces simbólicos reales también dentro de esos fixtures. Son pruebas del setup, no de la aplicación CinemaSeat.

Ejecuta la suite en el entorno objetivo y registra su resultado en el PR cuando corresponda a cambios del script. Una ejecución en Ubuntu WSL con fixtures en `/tmp` nativo no demuestra que Windows tenga permisos para crear enlaces: son entornos distintos. Para cambios pasivos de documentación, comprueba enlaces y coherencia sin ejecutar setup.

## Antes de entregar

- [ ] Distinguir catálogo futuro, ejemplos y skills realmente disponibles.
- [ ] Verificar rutas, enlaces y registro manual de las skills incorporadas.
- [ ] Mantener el alcance acordado, sin dependencias ni automatizaciones implícitas.
- [ ] Registrar comprobaciones ejecutadas, entorno, resultado y limitaciones; no afirmar validación en Windows sin evidencia.
- [ ] No incluir enlaces/adaptadores generados ni cambios ajenos en el PR.
- [ ] Si hubo fallo, inspeccionar posibles enlaces parciales sin asumir reversión.
- [ ] Pedir revisión a otra persona antes de integrar en `develop`.

## Recursos

- [Agent Skills](https://agentskills.io/): formato y orientación general; no configura este repositorio.
- [Skills de Anthropic](https://github.com/anthropics/skills): ejemplos externos para evaluar, no skills instaladas aquí.
- [README de skills de Prowler](https://github.com/prowler-cloud/prowler/blob/master/skills/README.md): referencia de organización; sus scripts y capacidades no se presuponen en CinemaSeat.
- [AGENTS.md](../AGENTS.md), [CONTRIBUTING.md](../CONTRIBUTING.md) y [REVIEW.md](../REVIEW.md): instrucciones y acuerdos locales.
