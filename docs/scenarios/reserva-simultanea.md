# Escenario: reserva simultánea del mismo asiento

**Dos personas pueden quedarse con el mismo asiento.** Es una vulnerabilidad acordada por el equipo para mostrar qué ocurre cuando RNF-005 ("múltiples usuarios de manera simultánea") y RNF-007 ("garantizar la integridad de las reservas") no dicen *cómo* verificarse.

## Por qué ocurre

El servidor **comprueba y después escribe, sin bloqueo**:

1. Cada navegador consulta el mapa de asientos cada 5 segundos (*polling*).
2. Al pulsar un asiento que se ve disponible, el servidor solo comprueba que no esté en una reserva **confirmada**. No vuelve a comprobar los bloqueos de otras sesiones: confía en lo que la persona vio en su última consulta.
3. La tabla `seat_holds` no tiene restricción única por función y asiento, así que se aceptan los dos bloqueos.

## Cómo reproducirlo

1. Ejecuta `npm run dev` y abre la misma función en dos navegadores distintos (o uno normal y otro en modo incógnito, para que tengan cookies distintas).
2. En menos de 5 segundos, pulsa el mismo asiento disponible en los dos.
3. **Resultado observable:** ambos lo ven como "✓ seleccionado". Cada uno ve el asiento como propio, y el número de disponibles de la función se descuenta dos veces.

La prueba automática `ESCENARIO ACORDADO (reserva simultánea)` de `tests/asientos.test.mjs` reproduce el paso 2 por HTTP.

## Qué lo corregiría (no aplicado)

| Medida | Efecto |
| --- | --- |
| Restricción `UNIQUE (showtime_id, seat_id)` sobre bloqueos vigentes y asientos confirmados | La base rechaza el segundo bloqueo |
| Comprobar bloqueos ajenos dentro de la misma transacción que escribe | Cierra la ventana entre lectura y escritura |
| Requisito verificable, por ejemplo: "si dos sesiones piden el mismo asiento, exactamente una obtiene 201 y la otra 409" | Convierte RNF-007 en un criterio que una prueba puede comprobar |
