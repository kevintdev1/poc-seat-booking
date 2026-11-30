# Catálogo real y UX: actualización local de CinemaSeat

**Actualización implementada; integración automatizada aprobada y revisión de navegador pendiente.** Se mejora la presentación sin cambiar RF/RNF, compra simulada ni reglas de reserva. La [primera POC](primera-poc.md) queda preservada en `8bf131c` como punto de retorno (S1); sus 24/24 pruebas y revisión en Edge son evidencia histórica, no prueba de esta actualización.

## Catálogo y procedencia (S2, S7)

- Añadir diez películas reales con metadatos y carteles de fuentes públicas. La tarea de datos entregó la [procedencia documentada](../sources/cartelera-multicines.md), observada el **29 de noviembre de 2026**: ocho títulos corroborados en el DOM oficial de Multicines Scala y los diez con eventos de ese día en CineYa CCI. **Godzilla Minus Zero y Quiero Tu Sexo solo tienen respaldo secundario y clasificación «No verificada».** No se afirma cartelera oficial completa, disponibilidad en todos los complejos ni vigencia posterior.
- La fuente documenta diez WebP locales verificados (196 448 bytes en total, según la entrega de datos), con URL de origen, dimensiones y SHA-256 por archivo. La correspondencia de fichas/carteles con la aplicación sigue pendiente de revisión integrada. Las consultas directas a endpoints oficiales devolvieron 401; no se eludió esa restricción.
- La elección humana «Carteles reales con fuente identificada» permite únicamente diez archivos locales de carteles para esta demo. Identificar procedencia no acredita licencia de redistribución. Sin logotipos, marca de Multicines, otros activos externos ni autorización para publicar la demo. Preferir copias locales verificadas y mantener alternativa accesible si falla la imagen.
- Conservar las tres películas ficticias originales, sus IDs, funciones, asientos y reservas. Carga aditiva versionada, sin DELETE/REPLACE ni reasignaciones; no modificar títulos de IDs históricos. La API debe devolver las trece películas y la UI distinguir las tres originales como catálogo secundario.
- `Movie` admite `posterUrl`, `sourceUrl` y `sourceCheckedAt` opcionales; los seis campos históricos siguen siendo suficientes. No cambiar `PurchaseRequest`, confirmaciones ni repetición de compras anteriores.
- Usuarios, salas, funciones del **15 y 16 de junio de 2030** y precios siguen siendo ficticios. Horarios válidos de 00 a 23 horas, sin extrapolar la fórmula de la primera carga. Las tarifas de la primera POC se conservan: no representan horarios ni precios de Multicines.

## Recorrido y estados (S3–S6)

| Área | Contrato acordado |
| --- | --- |
| Diseño (S3) | Misma paleta, fuentes, tokens y primitivas de [CinemaSeat](../../design/system.md). Sin dependencias ni sincronización automática del sistema visual o reescritura del tablero original. |
| Disponibilidad (S4) | Estado automático compacto y comprensible; actualización manual secundaria. Avisar desconexión/error y conservar selección. GET/SSE, revisión, UUID e idempotencia no cambian; sin bloqueo temporal, TTL ni limpieza por abandono. |
| Diálogo previo (S5) | Antes de cualquier POST de compra: nombre/correo ficticios precargados para A/B, función, asientos y total. Perfil solo de presentación frontend, no enviado ni persistido. Cancelar/cerrar conserva selección, sin envío ni escrituras. Solo el botón final envía el pago simulado; solo éxito del servidor confirma reserva. |
| Conflicto y reintento (S5) | Si un asiento pasa a ocupado durante el diálogo, impedir confirmar hasta corregir; permitir quitar el seleccionado en conflicto. Respuesta incierta conserva el mismo UUID y cuerpo para reenvío idéntico. Mantener conflicto explícito y confirmación atómica del servidor. |
| Accesibilidad y estados (S5, S6) | Dialog existente con foco inicial/restaurado, Escape y teclado. Disponible verde (`success`), seleccionado ámbar (`primary`), ocupado peligro (`danger`), coherentes en mapa/leyenda/resumen/estados con texto, icono o ARIA, no solo color. Ocupado no seleccionable. Objetivos de 44 px y revisión a 375/1440 px y texto al 200 %. |

Sin autenticación, pagos reales, nuevas reglas de negocio ni ampliación del contrato de compra.

## Evidencia pendiente al integrar (S1–S7)

- [x] **Procedencia documentada:** tarea de datos entregada y documento de fuentes leído; distingue ocho corroboraciones oficiales y diez secundarias al 29 de noviembre de 2026, con diez carteles locales verificados por esa tarea. No equivale a revalidación independiente ni a vigencia posterior.
- [ ] **Correspondencia de fuentes pendiente:** contrastar las diez fichas/carteles integrados con atribución, fecha y límites del documento de fuentes.
- [x] **Preservación comprobada por HTTP:** trece películas y 52 funciones, cargas repetidas y reinicio estables. Una base v1 capturada mediante la API anterior conservó las doce disponibilidades originales, revisión, respuesta de repetición y cabeceras públicas tras la ampliación; sin consultar almacenamiento interno para las aserciones.
- [x] **Integración automatizada:** lint, tipos, build y 30/30 pruebas aprobados, sin omisiones. Lint terminó sin errores y con 17 advertencias en scripts privados de QA/investigación; se mantuvieron las reglas de aplicación y pruebas. Node emitió MODULE_TYPELESS_PACKAGE_JSON al cargar el perfil TypeScript desde una prueba, sin impedir su ejecución; no se cambió el tipo del paquete para silenciarlo.
- [ ] **Revisión de navegador pendiente:** comprobar disponibilidad automática/desconexión, modal antes de POST, cancelación sin escrituras, perfil no enviado/persistido, conflicto durante el modal, reintento seguro, estados, carteles/fallback, teclado, móvil/escritorio y texto ampliado.

Estas casillas no certifican implementación ni aprobación. Al cerrar, sustituir los pendientes solo con evidencia observada e indicar límites; no deducir vigencia, licencia, compatibilidad general ni cumplimiento completo de RNF.
