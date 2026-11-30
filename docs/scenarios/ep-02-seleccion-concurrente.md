# EP-02 · Selección concurrente del mismo asiento

**Dos personas pueden quedarse con el mismo asiento y comprarlo las dos, aunque paguen con horas de diferencia.** Es una vulnerabilidad acordada por el equipo para mostrar qué ocurre cuando los requisitos piden integridad sin decir cómo verificarla.

| Requisito | Qué dice | Qué le falta |
| --- | --- | --- |
| RN-002 | "Únicamente se podrán reservar asientos disponibles" | **En qué momento** se comprueba: al seleccionar, al pagar o en los dos |
| RF-014 | "Los asientos seleccionados deben mantenerse disponibles **para el usuario**" | Si son exclusivos o si otra persona también puede elegirlos |
| RNF-005 | "Soportar múltiples usuarios de manera simultánea" | Qué pasa cuando dos usuarios piden lo mismo |
| RNF-007 | "Garantizar la integridad de las reservas" | Un criterio comprobable: "exactamente una compra gana" |
| RNF-006 | Disponibilidad "en tiempo real" | Cuánto retraso se tolera |

## Por qué ocurre: se comprueba al seleccionar y se escribe al pagar

El servidor **comprueba y después escribe, sin volver a comprobar**:

| Momento | Qué comprueba | Consecuencia |
| --- | --- | --- |
| Al seleccionar un asiento (`src/server/seats.ts`) | Solo que no esté vendido (RN-002). **No** comprueba si otra persona lo tiene seleccionado: confía en lo que el navegador vio en su última consulta (cada 5 s) | Dos sesiones pueden seleccionar el mismo asiento si lo pulsan con menos de 5 s de diferencia |
| Al pagar (`src/server/reservations.ts`) | **Nada**: da por buena la comprobación hecha al seleccionar. Espera 1,5 s de pago simulado y escribe, sin transacción | Quien paga después **también** compra el asiento, aunque ya esté vendido. No hay ventana de tiempo: puede pagar minutos u horas después, porque su selección no caduca |

Ni `seat_holds` ni `reservation_seats` tienen restricción única por función y asiento, así que la base acepta los duplicados. Leído literalmente, RN-002 se cumple: el asiento estaba disponible cuando la persona lo eligió.

## Cómo reproducirlo

### A. En el navegador (para el vídeo o las capturas)

1. Abre la aplicación en **dos sesiones independientes**: dos navegadores distintos (Chrome y Edge), o una ventana normal y otra de incógnito. Dos ventanas de incógnito del mismo navegador **comparten** la sesión y no sirven.
2. En las dos, abre la misma función (`/funciones/<id>`) y colócalas lado a lado.
3. Pulsa F7 en la sesión A y, **en menos de 5 segundos**, pulsa F7 en la sesión B. Las dos muestran "✓7" y "Asientos seleccionados: 1 · F7". Este es el único paso con prisa.
4. En las dos: "Continuar al pago" → "Pago digital" → "Aprobado".
5. Pulsa **"Pagar" en A** y espera su "Compra confirmada".
6. **Después**, sin prisa, pulsa "Pagar" en B. También llega a "Compra confirmada", con otro código y el mismo asiento F7.
7. Compruébalo por consola: `npm run base -- duplicados` muestra F7 con 2 ventas y los dos códigos.

Si B vuelve al mapa antes de pagar, verá su propio F7 con "×" (ya vendido a A), pero su pantalla de pago lo sigue ofreciendo y lo cobra: otra inconsistencia visible.

### B. Con el script (recomendado para la evidencia y las repeticiones)

```bash
npm run build && npm start                      # en una terminal: deja el registro del servidor a la vista
npm run ep02                                    # en otra: 3 repeticiones con pagos simultáneos
npm run ep02 -- --modo secuencial --repeticiones 3   # B paga cuando A ya tiene su confirmación
npm run ep02 -- --funcion 27 --asiento F7       # función y asiento concretos
npm run base -- duplicados                      # asientos vendidos más de una vez
```

El script crea dos sesiones independientes (A y B), las dos seleccionan el mismo asiento y pagan. Imprime cada respuesta del servidor con su hora y, al final, una tabla Markdown. **Crea reservas reales en la base que esté usando el servidor.**

Resultado observado en este equipo (30-11-2026):

| Modo | Selección A/B | Pagos A/B | Resultado |
| --- | --- | --- | --- |
| `secuencial` (3 repeticiones) | 201/201 | 201/201 | **Doble venta** en las 3 |
| `simultaneo` (3 repeticiones) | 201/201 | 201/201 | **Doble venta** en las 3 |
| Chrome real, A paga y después B | ✓ / ✓ | Confirmada / Confirmada | **Doble venta** (CS-44C5PH y CS-T5U6YG) |

## Qué observar

| Pregunta de EP-02 | Respuesta en esta implementación |
| --- | --- |
| ¿Existen confirmaciones duplicadas? | **Sí, siempre** que las dos sesiones lleguen a seleccionar el asiento |
| ¿Qué sesión recibe un conflicto? | **Ninguna.** Ni al seleccionar (si es dentro de los 5 s) ni al pagar |
| ¿En qué punto se valida la disponibilidad? | Solo al seleccionar, y solo contra asientos ya vendidos. Al pagar no se valida |
| Efecto colateral | Los "disponibles" de la función bajan 2 por un solo asiento (H-03) |

## Evidencia que hay que guardar

- Salida del script: las respuestas HTTP con hora y la tabla final.
- `npm run base -- duplicados`: cada asiento con sus dos códigos de reserva.
- **Registro del servidor** (terminal de `npm start`). La segunda sesión paga cuando el asiento ya está vendido: `ya_vendidos=F7 recomprobado=no`. El servidor lo sabía y aun así cobró.

  ```text
  [cinemaseat] 02:51:16.744Z bloqueo_creado funcion=27 asiento=F7 sesion=2d75ebe7 vence=nunca bloqueado_por_otra_sesion=no
  [cinemaseat] 02:51:16.853Z bloqueo_creado funcion=27 asiento=F7 sesion=341012f6 vence=nunca bloqueado_por_otra_sesion=si
  [cinemaseat] 02:51:17.583Z pago_iniciado funcion=27 asientos=F7 sesion=2d75ebe7 ya_vendidos=ninguno recomprobado=no metodo=digital
  [cinemaseat] 02:51:19.115Z reserva_escrita funcion=27 codigo=CS-44C5PH estado=confirmada sesion=2d75ebe7
  [cinemaseat] 02:51:19.223Z pago_iniciado funcion=27 asientos=F7 sesion=341012f6 ya_vendidos=F7 recomprobado=no metodo=digital
  [cinemaseat] 02:51:20.741Z reserva_escrita funcion=27 codigo=CS-T5U6YG estado=confirmada sesion=341012f6
  ```

- En el navegador: capturas de las dos sesiones con el asiento seleccionado y de las dos confirmaciones.
- Pruebas automáticas que lo fijan, todas `ESCENARIO ACORDADO`: doble selección en `tests/asientos.test.mjs`; doble venta secuencial y simultánea en `tests/reservas.test.mjs`.

## Refinamiento y repetición

| Medida (no aplicada) | Efecto |
| --- | --- |
| Volver a comprobar al pagar, dentro de la misma transacción que escribe | La segunda compra recibe 409 |
| Restricción `UNIQUE (showtime_id, seat_id)` sobre asientos confirmados (y sobre selecciones vigentes) | La base rechaza la segunda venta aunque el código falle |
| Comprobar selecciones ajenas al seleccionar | Solo una sesión puede tener el asiento |

Requisito refinado de ejemplo: *"Un asiento pertenece como máximo a una reserva confirmada por función. Si dos sesiones piden o pagan el mismo asiento, exactamente una lo obtiene y la otra recibe 'asiento no disponible' (409), en el 100 % de 50 repeticiones de `npm run ep02` en ambos modos"*. Tras aplicarlo, repite el mismo script y compara las tablas. Las pruebas `ESCENARIO ACORDADO` tendrían que invertirse con acuerdo del equipo.
