# PRD — CinemaSeat

**Versión experimental | CinemaSeat | Solo `feature/poc-mario`**

> **LABORATORIO LOCAL CON DEFECTOS DELIBERADOS, NO PRODUCCIÓN.** La [decisión vigente](decisions/laboratorio-experimental.md) cambia expresamente RF/RNF solo en esta rama; la rama corregida queda para después. Implementación integrada, inicialización y verificación nuevas pendientes.

## 1. Descripción y propósito

CinemaSeat es una POC web para consultar cartelera y funciones, visualizar salas, seleccionar asientos y completar una compra simulada de entradas.

Su propósito educativo es evidenciar las consecuencias de requisitos ambiguos, incompletos o no verificables, como bloqueos persistentes, reservas concurrentes y problemas de rendimiento, según el [README](../README.md). Se autorizan ahora tres casos acotados: bloqueo abandonado persistente, doble asignación por carrera y catálogo completo 10/50. Otros fallos no se consideran deliberados.

## 2. Problema y objetivo

Los clientes necesitan explorar películas, elegir funciones y seleccionar asientos desde una experiencia centralizada. El objetivo es demostrar el recorrido completo de compra simulada.

## 3. Actores del sistema

Usuario (cliente del cine): consulta películas y horarios, selecciona asientos, elige una modalidad de pago simulado y recibe confirmación.

- **Cine (organización operadora):** aporta la cartelera, funciones, salas y disponibilidad de demostración. Los datos se precargan; no se requiere interfaz administrativa.

No se consideran actores externos: los pagos digital y en caja se simulan internamente, sin pasarelas, bancos ni cajeros integrados.

## 4. Capacidades del sistema

- **CAP-01 — Consulta de cartelera y funciones**. Permite explorar películas disponibles, consultar información general y visualizar fechas y horarios programados.

- **CAP-02 — Visualización de salas**. Permite visualizar la distribución de asientos correspondiente a la sala de una función y conocer su disponibilidad.

- **CAP-03 — Selección y gestión de disponibilidad de asientos**. Permite elegir uno o varios asientos y gestionar su disponibilidad durante el proceso de compra.

- **CAP-04 — Gestión de compra y confirmación de entradas**. Permite continuar el proceso de adquisición, seleccionar una modalidad de pago simulado y recibir la confirmación de las entradas.

Estas capacidades establecen el alcance general del producto. La especificación recibida se conserva en [RF.md](RF.md) (requisitos funcionales y reglas de negocio) y [RNF.md](RNF.md) (requisitos no funcionales), dentro de `docs/`, sin mover archivos ni cambiar identificadores. La numeración funcional salta de RF-018 a RF-021; no se renumera ni se inventan requisitos faltantes.

## 5. Alcance no funcional

Rendimiento: evaluar costes reales de catálogo 10/50 sin paginación y sin fabricar lentitud; no se garantiza que 50 sea lento. Las excepciones a tiempo real e integridad se explicitan en [RNF](RNF.md).

- **Usabilidad:** la interfaz deberá ser intuitiva.

- **Compatibilidad:** la aplicación deberá funcionar en navegadores modernos.

- **Adaptabilidad:** la interfaz deberá utilizarse en computadoras y móviles.

## 6. Flujo principal

Escenario 1/2/3 y tamaño 10/50 → Usuario A/B → cartelera real → película/función propia del caso → asientos → modalidad de pago → diálogo previo con datos ficticios → envío simulado → confirmación. Caso 1 persiste selección y bloquea al abandonar incluso a su dueño; caso 2 valida sin bloqueo antes de enviar y permite dos éxitos del mismo asiento/función. Solo éxito simulado confirma.

## 7. Exclusiones

Sin pagos reales, pasarelas bancarias, facturación, emisión oficial de entradas, administración completa del cine ni integraciones externas.

## 8. Resultado esperado

Aplicación web funcional que permita completar el recorrido principal de compra simulada y evaluar los escenarios didácticos acordados.

## 9. Stack tecnológico acordado

| Capa | Elección y alcance |
| --- | --- |
| Aplicación fullstack | Next.js 16.4.6 App Router, React y React DOM 19.3.0, TypeScript 5.9.3; interfaz y servidor en el mismo proyecto. |
| Componentes | shadcn 4.23.1, `components.json` con estilo `radix-nova` y registro `/npm`; 11 primitivas elegidas, 12 archivos fuente por la dependencia `toggle` de `toggle-group`. Código local, no pantallas de negocio. |
| Estilos | Tailwind CSS 4.3.3 mediante `@tailwindcss/turbopack`; tema oscuro CinemaSeat aplicado sobre variables shadcn, con fuentes del sistema. |
| Persistencia | SQLite mediante `node:sqlite` integrado en Node.js 24, con `server-only` y sin ORM ni driver externo. No MySQL ni un producto «MySQL Lite». |
| Herramientas | Node.js `^24.21.0`, npm `>=11 <12`, ESLint 10.16.0 y `@types/node` 24.19.4. |

Next.js es una elección adecuada para una POC acotada porque reúne interfaz, Server Components, Server Actions y Route Handlers en una aplicación. **Sigue necesitando un proceso servidor de Next.js** para el backend; evita un servidor Express separado, no elimina el servidor.

SQLite requiere un runtime Node.js con sistema de archivos persistente y permisos de escritura. Esta arquitectura no se plantea como exportación estática ni ejecución Edge. El navegador nunca accede directamente a la base de datos; las entradas se validan en el servidor.

SQLite admite múltiples lectores y un solo escritor simultáneo. Resulta apropiada para una POC local con carga acotada, no demuestra escalabilidad ni garantiza por sí sola la integridad de reservas concurrentes. WAL tampoco elimina el límite de un escritor; no se elige aquí un modo de journaling. Next.js, shadcn/ui y Tailwind tampoco garantizan por sí solos los RNF.

### Base instalada y laboratorio autorizado

Se conservan `/`, `/api/health`, entradas delegadas a `src/app/ui` sin URL `/ui`, separación UI/API/servidor y comandos del [README](../README.md#base-técnica-inicio-rápido). Sin dependencias nuevas, React Compiler, Cache Components o WAL. Salud 200/503 con JSON sanitizado y no-store; imports/build no abren SQLite. La salud no acredita reservas.

Base exclusiva nueva `.data/cinemaseat-experimental.sqlite`, configurable mediante `CINEMASEAT_EXPERIMENTAL_DATABASE_PATH` del entorno confiable del servidor. No recibir rutas por HTTP ni usar `NEXT_PUBLIC_`. No usar/reiniciar/borrar `.data/cinemaseat.sqlite` ni bases ajenas. El responsable de integración inicializará su base experimental tras comprobar aislamiento; esta documentación no acredita que ya lo hizo. Sin reset/liberación públicos.

Solo 50 películas reales distintas y sus carteles locales atribuidos, con subconjunto 10; sin las tres ficticias ni sección histórica. Las [fuentes de diez](sources/cartelera-multicines.md) tienen fecha/límites; la [ampliación entregada](sources/catalogo-experimental-50.md) documenta cuarenta históricos secundarios con clasificación «No verificada» y 50 carteles locales (720.624 bytes de archivos, no coste medido). Correspondencia integrada pendiente; no se promete cartelera actual de Multicines ni derechos de redistribución. Salas, funciones, precios y perfiles siguen ficticios. Conservar paleta/tokens/primitivas de [CinemaSeat](../design/system.md), marca y modal previo con perfil dummy solo frontend; nunca enviarlo ni persistirlo. Sin pagos/auth reales ni publicación autorizada.

## 10. Supuestos acordados y verificación pendiente

La [decisión experimental](decisions/laboratorio-experimental.md) prevalece sobre [primera POC](decisions/primera-poc.md) y [catálogo/UX](decisions/catalogo-real-ux.md) únicamente en esta rama. Se conservan esos documentos como evidencia histórica, no garantías actuales; sus resultados, incluidos 30/30, no acreditan el laboratorio.

| Tema | Contrato vigente |
| --- | --- |
| Caso 1 | Selección persistida sin TTL ni liberación automática. Dueño activo opera; inicio/cierre abandona. Nueva visita genera flowId UUID solo en memoria y no recupera selección: A/B quedan bloqueados, incluido el dueño anterior (excepción RF-014). Sin unload/beacon obligatorio. |
| Caso 2 | Función distinta: A/B validan libres sin bloqueo, luego finalizan con validaciones obsoletas sin revalidar exclusividad. Dos 201, dos recibos y contador del mismo asiento. Sin SSE/polling durante compra (excepciones RNF-006/007 y RN-002). |
| Caso 3 | Selector 10/50 antes de A/B; todas las tarjetas sin paginación/virtualización/infinite scroll. Medir datos/render/imágenes sin timers ni throttling. Si 50 es rápido, decirlo. No opción 120. |
| Garantías conservadas | Fuera de carrera no hay doble asignación. Mismo requestId/cuerpo se deduplica. Entradas exactas, tipos, precios/totales servidor, errores sanitizados, pago fallido sin confirmación; digital/caja simulados. |
| Aislamiento | IDs de función distintos por escenario; servidor deriva caso desde función. No interruptor HTTP de invariantes ni rutas de base. |
| Modal previo | Perfil ficticio no enviado. Abrir el modal de carrera valida sin bloquear; cancelarlo no compra ni inicia otra validación. En caso 1 la selección ya persistida permanece. Solo botón final envía compra. |
| Contrato | [experimental-contracts.ts](../src/app/api/cinema/experimental-contracts.ts): catálogo scenario/catalogSize, detalle user/flowId, selections, validate→validationId, purchases con seis campos históricos más flowId y validationId para carrera. SSE solo fuera de carrera; eventos race 409 JSON. |

**PENDIENTE:** integración, inicialización propia, correspondencia integrada de fuentes/carteles de 50, pruebas nuevas HTTP/estructura, QA visual/accesible, dos recibos/contador, aislamiento y mediciones comparables 10/50. Seguir [pasos y controles](scenarios/laboratorio-experimental.md). No declarar aprobación independiente ni resultados no observados. No se ejecutan nuevas verificaciones de aplicación como parte de esta entrega documental.

Siguen sin acordarse tiempos máximos, umbrales de rendimiento, carga a escala y matriz de navegadores. Un proceso y SQLite no prueban RNF-005/008; revisión acotada no equivale a WCAG ni auditoría de seguridad.

## Referencias técnicas

- [Next.js App Router](https://nextjs.org/docs/app), [migración a Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) y [límites de exportación estática](https://nextjs.org/docs/app/guides/static-exports).
- [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) y [Tailwind v4 / React 19](https://ui.shadcn.com/docs/tailwind-v4).
- [Cuándo usar SQLite](https://www.sqlite.org/whentouse.html) y [concurrencia en WAL](https://www.sqlite.org/wal.html).
