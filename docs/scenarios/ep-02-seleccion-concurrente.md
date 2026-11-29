# EP-02 · Selección concurrente del mismo asiento

**Dos personas pueden quedarse con el mismo asiento y, si pagan a la vez, el asiento se vende dos veces.** Es una vulnerabilidad acordada por el equipo para mostrar qué ocurre cuando los requisitos piden integridad sin decir cómo verificarla.

| Requisito | Qué dice | Qué le falta |
| --- | --- | --- |
| RF-014 | "Los asientos seleccionados deben mantenerse disponibles **para el usuario**" | Si son exclusivos o si otra persona también puede elegirlos |
| RNF-005 | "Soportar múltiples usuarios de manera simultánea" | Qué pasa cuando dos usuarios piden lo mismo |
| RNF-007 | "Garantizar la integridad de las reservas" | Un criterio comprobable: "exactamente una compra gana" |
| RNF-006 | Disponibilidad "en tiempo real" | Cuánto retraso se tolera |

## Por qué ocurre

El servidor **comprueba y después escribe, sin bloqueo**, en dos momentos:

| Momento | Qué comprueba | Ventana vulnerable |
| --- | --- | --- |
| Al seleccionar un asiento (`src/server/seats.ts`) | Solo que no esté en una reserva **confirmada**. No vuelve a comprobar los bloqueos de otras sesiones: confía en lo que el navegador vio en su última consulta | Hasta **5 s** (intervalo del *polling*), más lo que tarde la persona en pulsar |
| Al pagar (`src/server/reservations.ts`) | Que ningún asiento esté confirmado. **Después** espera 1,5 s de pago simulado y **luego** escribe, sin transacción | Los **1,5 s** del pago simulado |

Ni `seat_holds` ni `reservation_seats` tienen restricción única por función y asiento, así que la base acepta los duplicados.

## Cómo reproducirlo

### A. Con el script (recomendado para la evidencia y las repeticiones)

```bash
npm run build && npm start                      # en una terminal: deja el registro del servidor a la vista
npm run ep02                                    # en otra: 3 repeticiones con pagos simultáneos
npm run ep02 -- --modo secuencial --repeticiones 3
npm run ep02 -- --funcion 27 --asiento F7       # función y asiento concretos
```

El script crea dos sesiones independientes (A y B), las dos bloquean el mismo asiento y pagan. Imprime cada respuesta del servidor con su hora y, al final, una tabla Markdown. **Crea reservas reales en la base que esté usando el servidor.**

Resultado observado en este equipo (29-11-2026):

| Modo | Bloqueos A/B | Pagos A/B | Resultado |
| --- | --- | --- | --- |
| `simultaneo` (3 repeticiones) | 201/201 | 201/201 | **Doble venta** en las 3 |
| `secuencial` | 201/201 | 201/409 | Una venta; B recibe `asientos_no_disponibles` |

### B. En el navegador (para el vídeo o las capturas)

1. Abre la aplicación en **dos sesiones independientes**: dos navegadores distintos (Chrome y Edge), o una ventana normal y otra de incógnito. Dos ventanas de incógnito del mismo navegador **comparten** la sesión y no sirven.
2. En las dos, abre la misma función (`/funciones/<id>`) y colócalas lado a lado.
3. Pulsa F7 en la sesión A y, **en menos de 5 segundos**, pulsa F7 en la sesión B. Las dos muestran "✓7" y "Asientos seleccionados: 1 · F7".
4. En las dos: "Continuar al pago" → "Pago digital" → "Aprobado".
5. Pulsa "Pagar" en A y en B **con menos de 1,5 s de diferencia**.
6. Las dos llegan a "Compra confirmada", con códigos distintos y el mismo asiento F7.

Si B paga claramente después, recibe "Alguno de tus asientos ya fue comprado": eso también es una observación válida (dónde se detecta el conflicto).

## Qué observar

| Pregunta de EP-02 | Respuesta en esta implementación |
| --- | --- |
| ¿Existen confirmaciones duplicadas? | Sí, si los pagos coinciden en la ventana de 1,5 s |
| ¿Qué sesión recibe un conflicto? | Ninguna al seleccionar. Al pagar, solo la que llega cuando la otra ya escribió |
| ¿En qué punto se valida la disponibilidad? | Al seleccionar (solo contra confirmadas) y al pagar (antes de esperar el pago, no al escribir) |
| Efecto colateral | Los "disponibles" de la función se descuentan dos veces por un solo asiento (`/funciones/<id>`) |

## Evidencia que hay que guardar

- Salida del script: las respuestas HTTP con hora y la tabla final.
- **Registro del servidor** (terminal de `npm start`). La carrera se ve en el orden de las líneas: las dos sesiones pasan `pago_comprobado` **antes** de que ninguna llegue a `reserva_escrita`.

  ```text
  [cinemaseat] 22:19:03.440Z bloqueo_creado funcion=27 asiento=F7 sesion=f747eeef … bloqueado_por_otra_sesion=no
  [cinemaseat] 22:19:03.450Z bloqueo_creado funcion=27 asiento=F7 sesion=2cbe5948 … bloqueado_por_otra_sesion=si
  [cinemaseat] 22:19:03.459Z pago_comprobado funcion=27 asientos=F7 sesion=f747eeef metodo=digital
  [cinemaseat] 22:19:03.461Z pago_comprobado funcion=27 asientos=F7 sesion=2cbe5948 metodo=digital
  [cinemaseat] 22:19:04.976Z reserva_escrita funcion=27 codigo=CS-62Y6UN estado=confirmada sesion=f747eeef
  [cinemaseat] 22:19:04.987Z reserva_escrita funcion=27 codigo=CS-TEGWXZ estado=confirmada sesion=2cbe5948
  ```

- En el navegador: capturas sincronizadas de las dos sesiones y de las dos confirmaciones con el mismo asiento.
- Pruebas automáticas que lo fijan: `ESCENARIO ACORDADO` en `tests/asientos.test.mjs` (doble bloqueo) y en `tests/reservas.test.mjs` (doble venta).

## Refinamiento y repetición

| Medida (no aplicada) | Efecto |
| --- | --- |
| Restricción `UNIQUE (showtime_id, seat_id)` sobre bloqueos vigentes y sobre asientos confirmados | La base rechaza el segundo bloqueo o la segunda venta |
| Comprobar y escribir dentro de **una** transacción `BEGIN IMMEDIATE` | Cierra la ventana entre lectura y escritura |
| Volver a validar al escribir, no solo antes de esperar el pago | La segunda compra recibe 409 |

Requisito refinado de ejemplo: *"Si dos sesiones piden el mismo asiento, exactamente una obtiene 201 y la otra 409, en el 100 % de 50 repeticiones de `npm run ep02`"*. Tras aplicarlo, repite el mismo script con las mismas repeticiones y compara las tablas. Las pruebas `ESCENARIO ACORDADO` tendrían que invertirse con acuerdo del equipo.
