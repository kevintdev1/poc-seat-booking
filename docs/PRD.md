# PRD — CinemaSeat (Especificación Refinada Orientada a TDD)

**Versión:** 2.1 (Especificación congelada, atómica y trazable conforme a ISO/IEC/IEEE 29148 e ISO/IEC 25010)  
**Fecha:** 29 de noviembre de 2026  
**Proyecto:** `poc-seat-booking` — CinemaSeat  
**Fuentes de contexto:** [README](../README.md), línea base histórica y escenarios `EP-01`..`EP-03` consolidados en §2.5, stack tecnológico acordado, decisiones confirmadas en [domain-and-rules.md §5](domain-and-rules.md#5-parámetros-de-negocio-confirmados) y guía [skills/requirements.md](../skills/requirements.md).

---

## 1. Propósito y enfoque del proyecto

CinemaSeat es una aplicación web de reserva de entradas de cine que permite explorar la cartelera, consultar detalle de películas y funciones programadas, visualizar la distribución de asientos de una sala, retener temporalmente uno o varios asientos y completar una compra simulada en dólares estadounidenses (`USD`) con confirmación trazable en horario operativo de Guayaquil, Ecuador (`America/Guayaquil`, UTC-5).

A diferencia de la línea base con requisitos ambiguos, esta especificación define la **versión rigurosa, modular y verificable** del producto. Su objetivo es demostrar cómo una ingeniería de requisitos precisa —acompañada de contratos explícitos, reglas de negocio centralizadas, máquinas de estado, taxonomía ISO/IEC 25010, historias de usuario, casos de uso y especificaciones TDD— permite que tanto desarrolladores como agentes de IA construyan un sistema íntegro sin ambigüedades ni vacíos de verificación, resolviendo de forma comprobable los fallos evaluados en los escenarios de prueba:

- **EP-01 (Abandono del proceso de compra):** prevención de bloqueos permanentes mediante política explícita de retención temporal (`300 s`, recortada al inicio de la función), liberación automática al expirar y recuperación controlada mientras la retención siga vigente.
- **EP-02 (Selección concurrente del mismo asiento):** garantía de exclusividad y confirmación atómica en servidor y base de datos para eliminar dobles reservas y respuestas inconsistentes.
- **EP-03 (Rendimiento del catálogo sin paginación):** paginación, normalización de búsqueda en español y filtrado en servidor con métricas cuantificables sobre catálogos de `10`, `100`, `500` y `1.000` películas.

---

## 2. Actores, alcance y línea base histórica

### 2.1 Actores

| Actor | Rol en el sistema | Interacción |
| --- | --- | --- |
| **Usuario (Cliente del cine)** | Explora la cartelera, consulta horarios, visualiza salas, selecciona asientos, elige modalidad de pago simulado y obtiene confirmación de reserva. | Interfaz web responsiva (escritorio y móvil) con sesión técnica anónima emitida por el servidor (sin registro obligatorio). |
| **Cine (Operador / Semilla de datos)** | Provee el catálogo de películas, salas, distribución de asientos, tarifas en `USD` y funciones precargadas en horario `America/Guayaquil`. | Datos precargados mediante scripts de seed reproducibles (incluyendo perfiles de `10`, `100`, `500` y `1.000` películas). No existe interfaz administrativa. |

No participan actores externos reales: tanto el **pago digital** como el **pago en caja** se simulan internamente en el servidor sin integraciones con pasarelas, bancos ni terminales POS.

### 2.2 Capacidades del sistema

| ID | Capacidad | Resumen funcional | Escenarios vinculados |
| --- | --- | --- | --- |
| **CAP-01** | Consulta de cartelera y funciones | Exploración paginada del catálogo, búsqueda insensible a mayúsculas y tildes en español, filtrado combinado en servidor, consulta de detalle de película, selección de fecha/horario en `America/Guayaquil`, información de sala y disponibilidad actualizada por función. | `EP-03` |
| **CAP-02** | Visualización de salas | Renderizado de la distribución espacial (filas, columnas, categorías y precios en `USD`) de los asientos de la sala de una función con diferenciación visual, semántica y táctil de estados. | `EP-01`, `EP-02` |
| **CAP-03** | Selección y gestión de disponibilidad de asientos | Selección y modificación de `1` a `8` asientos disponibles, retención temporal exclusiva (hold) con TTL de `300 s` controlado en servidor, recuperación dentro del flujo y liberación explícita o automática al expirar. | `EP-01`, `EP-02` |
| **CAP-04** | Gestión de compra y confirmación de entradas | Cálculo determinista de importes en centavos de `USD`, resumen previo, selección de modalidad de pago simulado (`DIGITAL` o `EN_CAJA`), ejecución atómica de pago/confirmación, emisión de comprobante inmutable, idempotencia y recuperación guiada ante errores. | `EP-01`, `EP-02` |

### 2.3 Flujo principal de extremo a extremo

El flujo completo de interacción, junto con precondiciones, garantías de éxito, flujos alternos y excepciones, está formalizado en [user-stories-and-use-cases.md](user-stories-and-use-cases.md):

```text
Cartelera paginada (búsqueda normalizada / filtros AND)
  → Detalle de película y selección de función (fecha en America/Guayaquil / horario)
  → Mapa de sala (disponibilidad vigente + sesión técnica anónima)
  → Selección y retención temporal exclusiva de asientos (TTL 300 s, tope starts_at)
  → Resumen de reserva (USD) y selección de modalidad de pago (DIGITAL / EN_CAJA)
  → Ejecución de pago simulado (idempotente) y confirmación atómica en servidor
  → Comprobante inmutable de confirmación (o recuperación guiada ante rechazo / conflicto / expiración / red)
```

### 2.4 Exclusiones explícitas (Fuera de alcance / N/A en la POC)

Quedan fuera del alcance de esta versión:
- **Pasarelas de pago reales e interoperabilidad externa (ISO 25010 Compatibilidad — Interoperabilidad: N/A):** sin procesamiento bancario, tarjetas reales, facturación fiscal, torniquetes físicos ni envío de correos/SMS externos.
- **Gestión administrativa mediante UI:** cartelera, salas, funciones y tarifas se cargan únicamente mediante scripts de seed reproducibles.
- **Registro y autenticación de cuentas de usuario:** la identidad operativa durante la compra se gestiona mediante una sesión técnica anónima emitida por el servidor (motivo por el cual `RF-019` y `RF-020` de la línea base v1.0 fueron retirados).
- **Mitigación distribuida de acaparamiento masivo de asientos (*rate limiting* / antibot — ISO 25010 Seguridad — Anti-abuso de inventario: N/A en POC):** al operar en entorno local controlado sin cuentas de usuario, la limitación de tasa por IP/bot queda fuera del alcance de la POC (se mantiene la restricción de una retención activa por sesión y un máximo de `8` asientos por reserva).
- **Despliegue distribuido multi-nodo o ejecución en Edge Runtime:** incompatibles con SQLite local embebido sobre disco (`RES-001`, `RES-004`, `RES-005`).

### 2.5 Línea base histórica y trazabilidad de origen

Para garantizar trazabilidad verificable hacia atrás dentro del repositorio sin depender de documentos externos eliminados:
- **Línea base funcional (`RF-001`..`RF-018`, `RF-021`..`RF-027`):** proviene de la especificación inicial de CinemaSeat (cartelera, detalle, búsqueda, funciones, mapa de sala, selección, retención, resumen, pago simulado y comprobante).
  - **Requisitos retirados (`RF-019`, `RF-020`):** correspondían originalmente a captura de datos personales/registro de comprador; fueron retirados al decidir operación anónima con sesión técnica (§2.4) y sus IDs se reservan para no romper trazabilidad histórica.
  - **Requisitos derivados y de casos borde (`RF-028`..`RF-060`):** generados al dividir obligaciones compuestas, explicitar excepciones y cubrir los escenarios `EP-01`, `EP-02` y `EP-03`.
- **Línea base de calidad (`RNF-001`..`RNF-010`):** correspondía originalmente a enunciados generales de rendimiento (`RNF-001`, `RNF-009`), accesibilidad (`RNF-002`), diseño responsivo (`RNF-003`), seguridad (`RNF-004`), concurrencia (`RNF-005`), frescura de disponibilidad (`RNF-006`), integridad de datos (`RNF-007`), mantenibilidad (`RNF-008`) y compatibilidad de navegadores (`RNF-010`). Todos fueron refinados, cuantificados y clasificados bajo ISO/IEC 25010 en [RNF.md](RNF.md) (`RC-001`..`RC-033`).
- **Escenarios de prueba de referencia (`EP-01`, `EP-02`, `EP-03`):**
  - `EP-01`: abandono tras seleccionar `F7` y `F8` y avanzar a pago sin confirmar; verifica bloqueo temporal vigente, recuperación antes del vencimiento y liberación automática sin intervención tras expirar el plazo.
  - `EP-02`: selección/confirmación concurrente de `F7` por dos o más sesiones independientes; verifica exclusividad absoluta (`0` dobles reservas) y conflicto determinista.
  - `EP-03`: carga de cartelera con `10`, `100`, `500` y `1.000` películas comparando latencia API, payload transferido, tiempo de renderizado y nodos DOM en 3 repeticiones por volumen.

---

## 3. Stack tecnológico acordado y contexto arquitectónico

| Capa | Tecnología acordada | Implicaciones arquitectónicas verificables |
| --- | --- | --- |
| **Aplicación y API** | Next.js `16.4.6` con App Router y Route Handlers | Aplicación fullstack en un único servidor Node.js. Route Handlers dinámicos para API REST con validación estricta en servidor. No se permite exportación estática ni Edge Runtime para rutas que acceden a SQLite. |
| **Interfaz** | React `19.3`, TypeScript `5`, Tailwind CSS `4.3.3` y componentes shadcn/ui sobre Radix | Tipado estricto de extremo a extremo, componentes accesibles basados en primitivas Radix, diseño responsivo móvil/escritorio. |
| **Base de datos** | SQLite mediante `node:sqlite` | Persistencia relacional embebida en Node.js (sin ORM ni driver externo). El navegador nunca accede directamente a la base de datos. Requiere sistema de archivos con escritura persistente fuera de `public/`. |
| **Verificación y calidad** | `pnpm`, Vitest, Playwright + `@axe-core/playwright`, Biome | Pruebas unitarias, de integración SQLite, de contrato API, de rendimiento/seguridad y E2E multi-navegador. |

### Consideraciones críticas de SQLite para concurrencia y rendimiento

1. **Un escritor simultáneo y atomicidad:** SQLite soporta múltiples lectores simultáneos y un único escritor activo a la vez. La exclusividad de asientos (`EP-02`) requiere transacciones explícitas `BEGIN IMMEDIATE`, `PRAGMA busy_timeout`, `PRAGMA foreign_keys = ON` y restricciones `UNIQUE` a nivel de esquema para impedir condiciones de carrera (*check-then-act*).
2. **Fuente única de verdad temporal:** Toda expiración de retenciones (`EP-01`) se evalúa usando el reloj del servidor (epoch UTC en milisegundos, inyectable para TDD), nunca el reloj del cliente.
3. **Consultas paginadas, normalizadas e indexadas:** Para cumplir `EP-03` con `1.000` películas y búsqueda en español sin tildes (`RN-017`), las consultas de cartelera aplican `WHERE`, `ORDER BY`, `LIMIT` y `OFFSET` en SQL sobre columnas normalizadas indexadas, evitando cargar la tabla completa en memoria o serializarla en la respuesta HTTP.

---

## 4. Estructura de la documentación

| Documento | Contenido |
| --- | --- |
| [README.md](README.md) | Índice maestro, resumen cuantitativo, matriz de trazabilidad completa y guía del ciclo TDD. |
| [domain-and-rules.md](domain-and-rules.md) | Glosario del dominio, reglas de negocio (`RN-001`..`RN-020`), máquinas de estado, tablas de decisión y parámetros confirmados. |
| [user-stories-and-use-cases.md](user-stories-and-use-cases.md) | Representaciones complementarias: 8 Historias de Usuario (`HU-01`..`HU-08`, criterios INVEST) y 5 Casos de Uso estructurados (`CU-01`..`CU-05`). |
| [RF.md](RF.md) | **58 Requisitos Funcionales atómicos** (`RF-001`..`RF-018`, `RF-021`..`RF-060`; `RF-019`/`RF-020` retirados), libres de implementación, con patrón EARS y verificación BDD. |
| [RNF.md](RNF.md) | **33 Requisitos de Calidad (`RC-001`..`RC-033`) clasificados bajo ISO/IEC 25010** y **9 Restricciones (`RES-001`..`RES-009`)**, con métricas, umbrales y métodos de verificación. |
| [specs/00-tdd-strategy-and-contracts.md](specs/00-tdd-strategy-and-contracts.md) | Estrategia TDD, reloj inyectable, esquema SQLite (`BEGIN IMMEDIATE`, `UNIQUE`, normalización Unicode) y contratos HTTP `/api/*`. |
| [specs/01-catalog-and-showtimes.spec.md](specs/01-catalog-and-showtimes.spec.md) | Casos TDD (`TC-CAT-001`..`TC-CAT-024`) para cartelera, búsqueda sin tildes, filtros, paginación (`EP-03`) y funciones en `America/Guayaquil`. |
| [specs/02-seat-map-and-holds.spec.md](specs/02-seat-map-and-holds.spec.md) | Casos TDD (`TC-SEAT-001`..`TC-SEAT-024`) para mapa de sala, holds con TTL recortado a `starts_at` (`EP-01`), concurrencia (`EP-02`) y sincronización. |
| [specs/03-booking-and-payment.spec.md](specs/03-booking-and-payment.spec.md) | Casos TDD (`TC-BOOK-001`..`TC-BOOK-024`) para precios en `USD`, resumen, pago simulado (`DIGITAL`/`EN_CAJA`), confirmación atómica, idempotencia y fallos de red. |
| [specs/04-nfr-and-scenarios.spec.md](specs/04-nfr-and-scenarios.spec.md) | Verificación automatizada ISO 25010 (`TC-NFR-001`..`TC-NFR-026`, `TC-RES-001`..`TC-RES-005`) y protocolo reproducible de `EP-01`, `EP-02` y `EP-03`. |
