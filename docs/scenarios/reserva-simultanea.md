# Escenario: reserva simultánea del mismo asiento

**Dos personas pueden quedarse con el mismo asiento.** Es una vulnerabilidad acordada por el equipo para mostrar qué ocurre cuando RNF-005 ("múltiples usuarios de manera simultánea") y RNF-007 ("garantizar la integridad de las reservas") no dicen *cómo* verificarse.

## Por qué ocurre

El servidor **comprueba y después escribe, sin bloqueo**, en dos momentos:

| Momento | Qué comprueba | Ventana vulnerable |
| --- | --- | --- |
| Al bloquear un asiento (`src/server/seats.ts`) | Solo que no esté en una reserva **confirmada**. No vuelve a comprobar bloqueos de otras sesiones: confía en la última consulta periódica (cada 5 s) | Hasta 5 segundos más lo que tarde la persona en pulsar |
| Al pagar (`src/server/reservations.ts`) | Que ningún asiento esté confirmado; **después** espera 1,5 s de pago simulado y **luego** escribe, sin transacción | Los 1,5 s del pago simulado |

Ni `seat_holds` ni `reservation_seats` tienen restricción única por función y asiento, así que la base acepta los duplicados.

## Cómo reproducirlo

1. Ejecuta `npm run dev` y abre la misma función en dos navegadores distintos (o uno normal y otro en modo incógnito, para que tengan cookies distintas).
2. En menos de 5 segundos, pulsa el mismo asiento disponible en los dos.
3. **Resultado observable:** ambos lo ven como "✓ seleccionado". Cada uno ve el asiento como propio, y el número de disponibles de la función se descuenta dos veces.
4. Pulsa "Continuar al pago" en los dos y paga **a la vez** (con menos de 1,5 s de diferencia).
5. **Resultado observable:** las dos personas reciben "Compra confirmada" con el mismo asiento. Si una paga claramente después, recibe "Alguno de tus asientos ya fue comprado".

Las pruebas `ESCENARIO ACORDADO (reserva simultánea)` de `tests/asientos.test.mjs` (doble bloqueo) y `tests/reservas.test.mjs` (doble venta) lo reproducen por HTTP.

## Qué lo corregiría (no aplicado)

| Medida | Efecto |
| --- | --- |
| Restricción `UNIQUE (showtime_id, seat_id)` sobre bloqueos vigentes y asientos confirmados | La base rechaza el segundo bloqueo |
| Comprobar bloqueos ajenos dentro de la misma transacción que escribe | Cierra la ventana entre lectura y escritura |
| Requisito verificable, por ejemplo: "si dos sesiones piden el mismo asiento, exactamente una obtiene 201 y la otra 409" | Convierte RNF-007 en un criterio que una prueba puede comprobar |
