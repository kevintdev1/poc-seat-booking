# Requisitos Funcionales

> **Laboratorio local, no producción; solo `feature/poc-mario`.** La [decisión experimental](decisions/laboratorio-experimental.md) autoriza estas excepciones didácticas. Se conservan IDs y el salto RF-018 → RF-021; no existen RF-019/020. Los enunciados históricos siguientes se leen con esta tabla, no como garantías universales.

| Requisito/regla afectado | Aplicación explícita por escenario |
| --- | --- |
| RF-001–004 | Elegir escenario 1/2/3 y tamaño 10/50 antes de A/B. Solo películas reales; sin ficticias ni sección Primera POC. Caso 3 lista todas las tarjetas, sin paginación/virtualización/scroll infinito. [Fuentes estáticas de 50 entregadas](sources/catalogo-experimental-50.md); correspondencia integrada pendiente, no cartelera actual. |
| RF-008, RF-013 | Caso 2 no recibe SSE/polling/refresco automático durante la compra; conserva estado obsoleto para enseñar la carrera. Consulta explícita posterior permite observar ambos éxitos. Fuera de carrera se mantiene disponibilidad por SSE. |
| RF-011/012/014/018 | Caso 1 persiste selección en servidor: durante el recorrido activo el dueño puede operar. Al abandonar (inicio/cierre), nueva visita con otro flowId UUID solo en memoria: bloqueo también para el antiguo A y para B, sin quitar/retomar/pagar, expiración, liberación automática ni recuperación. **RF-014 deja de garantizar disponibilidad al dueño tras abandono**, deliberadamente. |
| RF-015/021/027, RN-002/004/006 | Caso 2 valida sin bloquear mientras libre y finaliza confiando en esa validación, sin volver a comprobar exclusividad: A/B pueden obtener 201/201 del mismo asiento/función. Se exceptúa RN-002 al finalizar; ambos recibos y contador se conservan. Solo pago simulado exitoso confirma. Otros escenarios no permiten doble asignación. |
| RF-016/017/022–026, RN-001/003/005 | Se mantienen total/precios servidor, resumen/modal previo con perfil ficticio local, errores sanitizados, entradas exactas y pagos digital/caja simulados. Perfil no enviado ni persistido. Reenvío idéntico con mismo UUID sigue idempotente; no se enseña duplicación por doble clic. |

Funciones con IDs aislados por caso; servidor deriva escenario de la función. [Tutorial y controles negativos](scenarios/laboratorio-experimental.md), implementación y verificación nuevas pendientes; los textos históricos no prueban cumplimiento experimental.

## Cartelera y películas

- **RF-001:** El sistema debe mostrar las películas disponibles en cartelera.
- **RF-002:** El usuario debe poder consultar la información relevante de cada película.
- **RF-003:** El sistema debe permitir buscar y filtrar las películas disponibles (opcional).
- **RF-004:** El usuario debe poder seleccionar una película para consultar sus funciones.

## Funciones y horarios

- **RF-005:** El sistema debe mostrar los horarios disponibles de cada película.
- **RF-006:** El usuario debe poder seleccionar la fecha y el horario de su preferencia.
- **RF-007:** El sistema debe mostrar la información correspondiente a la sala de la función seleccionada.
- **RF-008:** El sistema debe mantener actualizada la disponibilidad de las funciones.

## Visualización y selección de asientos

- **RF-009:** El sistema debe mostrar la distribución de los asientos de la sala.
- **RF-010:** El sistema debe diferenciar visualmente los asientos disponibles, ocupados y seleccionados.
- **RF-011:** El usuario debe poder seleccionar uno o varios asientos disponibles.
- **RF-012:** El usuario debe poder modificar su selección de asientos durante el proceso de reserva.
- **RF-013:** El sistema debe actualizar la disponibilidad de los asientos cuando se realice una reserva.
- **RF-014:** Los asientos seleccionados deben mantenerse disponibles para el usuario mientras realiza su reserva.

## Reserva de entradas

- **RF-015:** El sistema debe permitir reservar los asientos seleccionados.
- **RF-016:** El sistema debe calcular el importe total de la reserva.
- **RF-017:** El sistema debe mostrar un resumen de la reserva antes de su confirmación.
- **RF-018:** El usuario debe poder navegar entre las etapas del proceso de reserva sin perder su selección.
- **RF-021:** El sistema debe generar una confirmación de la reserva con su información correspondiente.
- **RF-022:** El sistema debe informar al usuario cuando ocurra algún problema durante el proceso de reserva.

## Pago simulado

- **RF-023:** El sistema debe mostrar las modalidades de pago disponibles para la compra de entradas.
- **RF-024:** El usuario debe poder seleccionar entre el pago digital y el pago en caja.
- **RF-025:** El sistema debe permitir simular el pago de las entradas seleccionadas.
- **RF-026:** El sistema debe informar al usuario sobre el resultado del proceso de pago.
- **RF-027:** El sistema debe actualizar el estado de la reserva según el resultado del pago.

## Reglas de negocio

- **RN-001:** Las reservas deben realizarse sobre funciones disponibles.
- **RN-002:** Únicamente se podrán reservar asientos disponibles.
- **RN-003:** El usuario podrá seleccionar los asientos que necesite para su reserva.
- **RN-004:** Los asientos se considerarán ocupados una vez confirmada la reserva.
- **RN-005:** El precio de la reserva dependerá de las características de la función y de los asientos seleccionados.
- **RN-006:** La compra de entradas será válida cuando el usuario complete correctamente el proceso de pago simulado.
