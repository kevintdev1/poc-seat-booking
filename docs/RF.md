# Requisitos Funcionales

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
