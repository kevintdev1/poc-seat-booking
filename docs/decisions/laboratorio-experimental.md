# Laboratorio experimental: autorización y límites

> **SOLO LABORATORIO LOCAL, NO PRODUCCIÓN.** Autorización explícita de defectos deliberados y cambios RF/RNF únicamente en `feature/poc-mario`. La rama corregida se hará después, bajo otra autorización; no se crea ni publica ahora.

## Decisión vigente

Esta decisión y los [escenarios reproducibles](../scenarios/laboratorio-experimental.md) sustituyen, solo en esta rama, las garantías incompatibles de [primera POC](primera-poc.md) y [catálogo/UX](catalogo-real-ux.md). Ambos documentos se conservan como referencia histórica, no garantía vigente. La evidencia anterior (incluidas 30/30 pruebas de catálogo/UX) no acredita el experimento.

| Caso | Fallo educativo autorizado | Límite que se conserva |
| --- | --- | --- |
| 1 — `stuck` | Selección persistida que queda bloqueada para A y B al abandonar, incluido su antiguo dueño. | El dueño del recorrido activo puede modificar/comprar antes de abandonar. Sin TTL, liberación automática ni recuperación pendiente. |
| 2 — `race` | Dos validaciones sin bloqueo mientras el asiento está libre permiten dos confirmaciones exitosas del mismo asiento/función. Se confía en la validación previa al finalizar, sin revalidar exclusividad. | Solo funciones de carrera; conservar ambos recibos y contador público. Mismo UUID/cuerpo repetido devuelve una única confirmación, no enseña doble clic. |
| 3 — `catalog` | Mostrar todas las 10 o 50 tarjetas sin paginación, virtualización ni scroll infinito, para medir costes reales. | No timers artificiales, CPU falsa ni throttling; 50 puede ser rápido. Una simulación futura requiere otro acuerdo. |

Funciones con IDs distintos por escenario: el servidor deriva el caso desde la función, nunca de un interruptor cliente que desactive integridad general. Fuera de carrera no se admite doble asignación. Se retiran deliberadamente RNF-007 y RNF-006 en caso 2 y RF-014 tras abandono en caso 1, por finalidad didáctica; [RF](../RF.md) y [RNF](../RNF.md) explicitan las contradicciones.

## Aislamiento y reinicio

Base nueva propia: `.data/cinemaseat-experimental.sqlite`; configuración confiable **solo servidor** `CINEMASEAT_EXPERIMENTAL_DATABASE_PATH`, sin `NEXT_PUBLIC_` ni parámetros HTTP de rutas. No usar, reiniciar ni borrar `.data/cinemaseat.sqlite`, su configuración normal o bases ajenas. No trasladar reservas históricas al laboratorio.

Integración informa respaldo validado de la base original y ausencia de la nueva base experimental, con checkpoint UX `eb33e9e` y contrato `e0e9b64`. Esto no acredita un reinicio. La persona responsable de integración inicializará una base experimental nueva tras verificar propiedad/aislamiento. **Esta entrega documental no acredita inicialización ni reinicio realizados.** Un reinicio posterior afecta únicamente selecciones, validaciones y compras del laboratorio propio; requiere operación local explícitamente autorizada, nunca endpoint público de reset/liberación. No se prescribe un comando de borrado.

## Catálogo y presentación

Solo películas reales distintas, sin las tres ficticias ni sección «Primera POC». Elegir escenario 1/2/3 y tamaño **10 o 50 antes de A/B** (no 120). Reutilizar las [fuentes de diez títulos](../sources/cartelera-multicines.md) con sus límites: ocho corroborados en Scala y diez en CineYa CCI al 29 de noviembre de 2026, sin vigencia posterior. La [entrega de 50](../sources/catalogo-experimental-50.md) documenta diez títulos previos más cuarenta históricos de fuente pública secundaria, con las cuarenta clasificaciones «No verificada» y 50 carteles locales (720.624 bytes de archivos, no transferencia medida). No representa cartelera actual de Multicines; la correspondencia integrada sigue pendiente. No inventar copias numeradas ni licencia de redistribución. Solo carteles locales atribuidos para la demo, sin logos ni otros recursos externos.

Conservar marca/paleta/tokens, estados accesibles y modal previo con perfil A/B ficticio. Nombre/correo son presentación local: no viajan ni se persisten. Sin autenticación, datos personales o dinero reales. Abrir el modal del caso 2 ejecuta validación previa sin bloqueo; cancelarlo no compra ni inicia otra validación. En caso 1 la selección ya persistida permanece. Solo éxito simulado genera confirmación; fallo no ocupa.

## Contrato público cerrado

Fuente compartida: [experimental-contracts.ts](../../src/app/api/cinema/experimental-contracts.ts). Tipos no sustituyen validación servidor; precios/totales se calculan allí. JSON directo, errores sanitizados `{error:string}`, sin SQL, trazas ni rutas.

| Método y ruta | Contrato |
| --- | --- |
| `GET /api/cinema?scenario=stuck\|race\|catalog&catalogSize=10\|50` | Catálogo del caso/tamaño elegido. |
| `GET /api/cinema/functions/[id]?user=A\|B&flowId=UUID` | Disponibilidad; selected/blocked/selectedBy/ownedByCurrentFlow y confirmationCount, sin revelar tokens ajenos. |
| `POST /api/cinema/selections` | Exactamente user, flowId, functionId, seatIds; devuelve disponibilidad (200). |
| `POST /api/cinema/validate` | Mismos cuatro campos; devuelve validationId y resumen (200), sin bloqueo. |
| `POST /api/cinema/purchases` | Seis campos anteriores: requestId, user, functionId, seatIds, paymentMethod, paymentResult; añade flowId y, solo para carrera, validationId obligatorio. Éxito 201, también repetición idéntica. |
| `GET /api/cinema/functions/[id]/events` | SSE solo fuera de carrera; carrera responde 409 JSON. Sin polling/refresco automático durante la carrera. |

UUID de recorrido nuevo en memoria por visita; volver al inicio o abrir otra pestaña/navegador no recupera tokens ni selecciones previas. La selección persiste en servidor sin depender de unload/beacon. UUID de solicitud distinto del flowId; repetir exactamente UUID/cuerpo es idempotente, cambiar contenido con la misma clave produce conflicto. Mantener entradas exactas, pertenencia de asientos/validación a usuario-recorrido-función, precios del servidor y estados 400/404/409/422/503 según contrato. No aceptar perfil dummy ni importes del cliente.

## Estado de entrega

Catálogo estático/fuentes de 50 entregados; implementación integrada, correspondencia visual, inicialización, pruebas nuevas, QA de navegador y mediciones 10/50: **PENDIENTES de evidencia de integración**. No reutilizar aprobación histórica ni una revisión inconclusa como aprobación nueva. Reproducir los casos y controles negativos antes de cerrar; registrar resultados reales y límites.
