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

Cartelera → película y función → sala → selección de asientos → modalidad de pago → diálogo previo con datos ficticios → envío del pago simulado → confirmación. El diálogo corresponde a la actualización acordada, pendiente de verificación integrada.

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

### Base instalada y ampliación autorizada

La base ejecutable y sus dependencias están instaladas. La primera POC amplía el inicio mínimo según las [decisiones acordadas](decisions/primera-poc.md), con backend y UI implementados, comprobaciones automatizadas aprobadas y revisión funcional acotada en Edge aprobada en la base histórica `8bf131c`. La [actualización de catálogo y UX](decisions/catalogo-real-ux.md) está acordada, con implementación y verificación integrada pendientes; aquella evidencia no acredita esta versión. `src/app/ui/` concentra la UI autorizada, documento/metadata, CSS del tema, `components/ui/` y `lib/utils.ts`; `src/app/page.tsx` y `layout.tsx` delegan en ella como entradas obligatorias. No se publica `/ui`: se conservan `/` y `/api/health`. `src/app/api/` mantiene handlers HTTP y `src/server/db.ts`, la conexión. Consulta el [inicio rápido](../README.md#base-técnica-inicio-rápido) y los ámbitos [app](../src/app/AGENTS.md), [UI](../src/app/ui/AGENTS.md), [API](../src/app/api/AGENTS.md), [servidor](../src/server/AGENTS.md) y [pruebas](../tests/AGENTS.md).

La conexión se abre bajo demanda y se cierra tras `SELECT 1`, sin abrir archivos durante imports/build. Usa `.data/cinemaseat.sqlite` por defecto o `CINEMASEAT_DATABASE_PATH` del entorno confiable del proceso; no requiere archivo de entorno. El archivo debe persistir fuera de `public/`, con permisos de escritura. Las rutas relativas parten de la raíz de ejecución.

`GET /api/health` usa runtime Node.js y ejecución dinámica: devuelve 200 con `{"status":"ok","database":"sqlite"}` o 503 con `{"status":"error","database":"unavailable"}`, sin detalles internos y con `Cache-Control: no-store`. Es salud técnica, no una API de reservas. La base contaba con siete casos con `node:test`: cuatro HTTP sobre producción después del build y tres de organización/guías/tema. La primera POC amplió esa base (evidencia histórica de `8bf131c`, no validación de la actualización): lint, tipos y build finalizaron con salida 0; `npm test` aprobó 24/24 casos sin omisiones. La verificación independiente reprodujo los 20 casos anteriores y las dos guardas nuevas de lint; los otros dos fijan títulos breves legibles con texto ampliado. Las comprobaciones HTTP incluyen validación, errores, pagos, persistencia, conflictos, repetición segura y SSE. No hay runner Playwright instalado. Los comandos reales están en el [README](../README.md#comprobar-y-ejecutar-producción).

**La bienvenida mínima es la base previa, no el límite de la nueva autorización.** La POC permite cartelera → función → asientos → resumen → pago simulado → confirmación, esquema SQLite y datos iniciales ficticios preservados; la actualización acordada añade diez películas reales con metadatos y carteles de fuente pública, sin sustituir las tres originales ni sus reservas. La [procedencia documentada](sources/cartelera-multicines.md) es del 29 de noviembre de 2026: ocho títulos corroborados en el DOM oficial de Scala y los diez en CineYa CCI. Godzilla Minus Zero y Quiero Tu Sexo solo tienen respaldo secundario y clasificación «No verificada»; no se afirma cartelera oficial completa ni vigencia posterior. Usuarios, salas, funciones del 15–16 de junio de 2030 y tarifas siguen siendo ficticios, no una oferta de Multicines. La primera POC cuenta con evidencia automatizada de integración y revisión del recorrido principal en Edge, no de compatibilidad general. Se conservan paleta, tipografía y componentes de la [guía visual](../design/system.md); los ejemplos del prototipo no son funcionalidad ejecutada. Sin autenticación real, bloqueo temporal ni TTL. No se configura WAL. React Compiler y Cache Components no están habilitados. El despliegue sigue pendiente; la salud técnica no acredita RF ni RNF.

## 10. Supuestos acordados y verificación pendiente

La [decisión de primera POC](decisions/primera-poc.md) sustituye la restricción de bienvenida mínima y fija los supuestos siguientes sin modificar ni renumerar RF/RNF. No autoriza fallos didácticos deliberados; la evidencia automatizada y sus límites se detallan en esa decisión.

| Tema | Acuerdo para esta POC |
| --- | --- |
| Identidad de demostración | «Comenzar demostración», Usuario A/B visible y selección independiente por pestaña; mismo servidor/SQLite, sin login ni datos reales. |
| Selección (RF-014, RF-018) | Intención local conservada al navegar y pagar; sin exclusividad, bloqueo temporal, TTL ni limpieza por abandono. Sin garantía tras recargar/cerrar. |
| Reserva y pago (RF-021, RF-027, RN-004, RN-006) | Resumen/total previo; digital y caja simulados con éxito/fallo controlable. Actualización acordada: modal anterior al POST con nombre/correo ficticios A/B, función/asientos/total; cancelar/cerrar no envía ni escribe, botón final envía. Perfil ficticio solo frontend, no enviado ni persistido. Solo éxito del servidor confirma y ocupa todos los asientos en una transacción; fallo permite corregir/reintentar sin reserva. |
| Conflicto e integridad | Validar disponibilidad al pagar; primera confirmación ocupa, compra incompatible obtiene 409 sin reserva parcial. Repetición idéntica con misma clave devuelve la misma confirmación. |
| Disponibilidad (RF-008, RF-013) | SSE entre dos sesiones con SQLite compartido; instantánea al conectar/reconectar y aviso de desconexión. Presentación automática compacta y actualización manual secundaria, sin cambiar GET/SSE, revisión ni garantías de latencia/escala. |
| Tarifas | Centavos USD ficticios según la decisión; servidor calcula total, sin dinero real ni nuevas políticas comerciales. |
| Catálogo y conservación | Diez películas reales nuevas y tres ficticias históricas, todas consultables por API; originales secundarias en UI. Carga aditiva versionada sin borrar/reemplazar/reasignar IDs, funciones, asientos ni compras anteriores. Metadatos opcionales `posterUrl`, `sourceUrl`, `sourceCheckedAt`; películas antiguas de seis campos válidas, compra y repetición histórica sin cambios. |
| Presentación | Misma paleta, tipografía y tokens; disponible verde, seleccionado ámbar, ocupado peligro, siempre con texto/icono/ARIA. Excepción local limitada a diez archivos de carteles reales atribuidos; sin marcas/logos, otras imágenes externas ni afirmación de licencia. |

**Pendiente de integración de catálogo/UX:** contrastar las fichas/carteles integrados con la procedencia documentada y sus límites, preservación de datos históricos y contratos, modal/cancelación/conflicto, disponibilidad y estados accesibles. Sin resultados nuevos de pruebas ni navegador todavía. La evidencia que sigue es histórica de la primera POC.

**Pendiente de acordar y verificar:** tiempos máximos de actualización/respuesta, volumen y perfil de carga, umbrales medibles de rendimiento y matriz concreta de navegadores/versiones. Dos pestañas no prueban concurrencia a escala. La integridad tiene evidencia HTTP acotada: en la carrera A/B se obtuvo 201/409, una confirmación, dos asientos ocupados y un incremento de revisión, sin reserva parcial. La revisión acotada en Edge headless 158 comprobó el recorrido principal, independencia A/B, selección/conflicto, pagos y SSE, en escritorio (1440 px), móvil (375 px) y texto al 200 %, sin desbordamiento de página ni excepciones JavaScript. También se comprobó el recorrido completo solo con teclado y la reconexión automática tras abrir SSE sin conexión, conservando selección y recibiendo una instantánea actualizada. La emulación offline no cortó el flujo previamente abierto: esa maniobra no acredita una caída física de red. Texto ampliado no equivale a zoom nativo del navegador. No hay auditoría de seguridad, evaluación WCAG ni cobertura de todos los navegadores; no se declaran satisfechos todos los RNF.

## Referencias técnicas

- [Next.js App Router](https://nextjs.org/docs/app), [migración a Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) y [límites de exportación estática](https://nextjs.org/docs/app/guides/static-exports).
- [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) y [Tailwind v4 / React 19](https://ui.shadcn.com/docs/tailwind-v4).
- [Cuándo usar SQLite](https://www.sqlite.org/whentouse.html) y [concurrencia en WAL](https://www.sqlite.org/wal.html).
