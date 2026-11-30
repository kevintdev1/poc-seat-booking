# PRD — CinemaSeat

**Versión 1.1 | 28 de noviembre de 2026 | CinemaSeat**

## 1. Descripción y propósito

CinemaSeat es una POC web para consultar cartelera y funciones, visualizar salas, seleccionar asientos y completar una compra simulada de entradas.

Su propósito educativo es evidenciar las consecuencias de requisitos ambiguos, incompletos o no verificables, como bloqueos persistentes, reservas concurrentes y problemas de rendimiento, según el [README](../README.md). El recorrido funcional de referencia no implica activar todos esos fallos: cada escenario didáctico debe acordar intención y criterios observables antes de reproducirse o corregirse.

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

Rendimiento: la consulta de cartelera y las interacciones deberán ser rápidas y fluidas.

- **Usabilidad:** la interfaz deberá ser intuitiva.

- **Compatibilidad:** la aplicación deberá funcionar en navegadores modernos.

- **Adaptabilidad:** la interfaz deberá utilizarse en computadoras y móviles.

## 6. Flujo principal

Cartelera → película y función → sala → selección de asientos → modalidad de pago → pago simulado → confirmación.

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

### Estado de la base instalada

La aplicación y sus dependencias están instaladas. `src/app/ui/` concentra las pantallas del recorrido, documento/metadata, CSS del tema y componentes; cada `page.tsx` las reexporta. No se publica `/ui`. `src/app/api/` mantiene los handlers HTTP y `src/server/`, la persistencia y las reglas de negocio. Consulta el [inicio rápido](../README.md#base-técnica-inicio-rápido) y los ámbitos [app](../src/app/AGENTS.md), [UI](../src/app/ui/AGENTS.md), [API](../src/app/api/AGENTS.md), [servidor](../src/server/AGENTS.md) y [pruebas](../tests/AGENTS.md).

La conexión se abre bajo demanda y se cierra en cada operación, sin abrir archivos durante imports/build. El esquema (versión 1) y los datos de demostración se crean en el primer acceso de negocio. Usa `.data/cinemaseat.sqlite` por defecto o `CINEMASEAT_DATABASE_PATH` del entorno confiable del proceso; no requiere archivo de entorno. El archivo debe persistir fuera de `public/`, con permisos de escritura. Las rutas relativas parten de la raíz de ejecución.

`GET /api/health` usa runtime Node.js y ejecución dinámica: devuelve 200 con `{"status":"ok","database":"sqlite"}` o 503 con `{"status":"error","database":"unavailable"}`, sin detalles internos y con `Cache-Control: no-store`. Es salud técnica; las API de negocio están en el [ámbito API](../src/app/api/AGENTS.md). Hay 29 casos con `node:test`: 4 de salud e inicio, 3 de organización/guías/tema y 22 del recorrido (cartelera, catálogo masivo, funciones, asientos, reserva y pago), sobre producción después del build; no hay runner Playwright instalado. Los comandos reales están en el [README](../README.md#comprobar-y-ejecutar-producción).

**El recorrido principal de compra simulada está implementado, leyendo literalmente los RF y RNF.** Se aplican paleta oscura y tipografía de la [guía visual](../design/system.md). Hay esquema, datos de demostración, bloqueo de asientos sin caducidad, pago simulado y reservas; no hay autenticación, migraciones ni WAL. React Compiler y Cache Components no están habilitados. El despliegue y las decisiones funcionales siguen pendientes; las comprobaciones de infraestructura no acreditan los RF ni RNF.

## 10. Decisiones funcionales

El equipo acordó implementar los RF literalmente y documentar cada supuesto de la IA. Las decisiones tomadas y los supuestos están en [docs/decisions/supuestos-ia.md](decisions/supuestos-ia.md); el escenario de reserva simultánea, en [docs/scenarios](scenarios/ep-02-seleccion-concurrente.md). Los temas que se acordaron antes de implementar fueron:

| Tema | Acordar antes de implementar |
| --- | --- |
| Selección temporal (RF-014, RF-018) | Duración (TTL), exclusividad, liberación al abandonar y conservación de la selección. |
| Reserva y pago (RF-021, RF-027, RN-004, RN-006) | Estados y transiciones: cuándo confirmar, ocupar asientos y considerar completada la compra simulada. |
| Disponibilidad y carga (RF-008, RF-013, RNF-001, RNF-005 a RNF-009) | Mecanismo de actualización en tiempo real, frescura medible, usuarios/carga y umbrales de rendimiento e integridad verificables. |

## Referencias técnicas

- [Next.js App Router](https://nextjs.org/docs/app), [migración a Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) y [límites de exportación estática](https://nextjs.org/docs/app/guides/static-exports).
- [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) y [Tailwind v4 / React 19](https://ui.shadcn.com/docs/tailwind-v4).
- [Cuándo usar SQLite](https://www.sqlite.org/whentouse.html) y [concurrencia en WAL](https://www.sqlite.org/wal.html).
