# EP-01 · Abandono del proceso de compra

**Si alguien abandona la compra, sus asientos quedan bloqueados para siempre.** Nadie más puede elegirlos y la interfaz los muestra como **"ocupados"**, aunque nunca se vendieron. Si además la persona cierra el navegador, pierde su propia selección y tampoco puede recuperarla. Es el escenario "permanencia de asientos bloqueados después de abandonar el proceso" del README.

## Por qué ocurre: el requisito no dice cuándo termina "mientras realiza su reserva"

RF-014 dice: *"Los asientos seleccionados deben mantenerse disponibles para el usuario **mientras realiza su reserva**"*. No dice cuánto dura eso, ni cómo saber que la persona dejó de reservar, ni qué hacer si cierra la pestaña. Leído literalmente, el sistema **nunca sabe que la persona se fue**, así que el bloqueo se mantiene indefinidamente. El equipo eligió reproducir exactamente eso.

| Requisito | Qué dice | Qué no dice (y se dejó sin resolver) |
| --- | --- | --- |
| RF-014 | "Mantenerse disponibles para el usuario mientras realiza su reserva" | Cuánto dura, cuándo se considera abandonada, qué la libera |
| RF-018 | "Navegar entre las etapas sin perder su selección" | Si eso incluye cerrar la pestaña o el navegador |
| RF-010 | Tres estados: disponible, ocupado, seleccionado | Cómo se ve un asiento que otra persona está eligiendo |
| RN-004, RN-006 | Ocupado al confirmar; compra válida al pagar | Si "pago en caja" confirma y si vence alguna vez |

## Decisiones aplicadas

| Decisión | Valor | Origen |
| --- | --- | --- |
| Duración del bloqueo | **Sin caducidad.** Se guarda `vence = nunca` en `seat_holds` | Decisión del equipo (revisada el 29-11-2026; antes era un TTL de 10 minutos) |
| Qué libera un asiento | Solo dos cosas: que la persona lo quite ("Quitar selección" o volver a pulsarlo) o una compra aprobada | Decisión del equipo |
| Abandono | Cerrar la pestaña o el navegador **no** libera nada; no hay detección de abandono | Supuesto IA |
| Identidad | Cookie de sesión sin duración: se conserva al cerrar la pestaña y se pierde al cerrar el navegador | Supuesto IA |
| Vista para otros | Un asiento bloqueado por otra persona se ve como "ocupado" | Supuesto IA (RF-010 literal) |
| Texto de la interfaz | "Apartamos tus asientos mientras realizas tu reserva", la frase del requisito sin plazo | Supuesto IA |

El código está en `src/server/domain.ts` (`HOLD_NEVER_EXPIRES`) y `src/server/seats.ts`.

## Cómo reproducirlo

### A. Con el script (registra cada estado con su hora)

```bash
npm run build && npm start      # en una terminal: deja el registro del servidor a la vista
npm run ep01                    # en otra: observa 6 minutos, cada 30 s
npm run ep01 -- --funcion 27 --asientos F7,F8 --minutos 15 --intervalo 15
npm run ep01 -- --liberar       # al terminar, quita los asientos de A (si no, quedan bloqueados para siempre)
```

La sesión A selecciona F7 y F8, abre la pantalla de pago y abandona. El script consulta cada 30 s cómo ven esos asientos **A** (el usuario original) y **B** (otra persona), y marca `← CAMBIO` si algo cambia. Al final cuenta los cambios, comprueba si A puede retomar el pago y si B puede quedarse con el asiento.

Salida esperada, resumida:

```text
A selecciona F7: HTTP 201 {"seatId":213} (sin hora de vencimiento)
A abre localhost:3000/funciones/27/compra (HTTP 200) y abandona el flujo
(+00:00) F7 A=seleccionado B=ocupado · F8 A=seleccionado B=ocupado
(+05:00) F7 A=seleccionado B=ocupado · F8 A=seleccionado B=ocupado
(+06:00) F7 A=seleccionado B=ocupado · F8 A=seleccionado B=ocupado
Cambios observados en 6 min: 0 · los asientos siguen bloqueados: el bloqueo no caduca
A vuelve al pago: todavía puede pagar: sus asientos siguen apartados
B intenta seleccionar F7 por la API: HTTP 201 … ← la API lo acepta aunque la interfaz de B lo muestre ocupado (ver EP-02)
```

Con `--minutos 60` el resultado es el mismo: no hay ningún plazo que vencer.

### B. En el navegador (procedimiento del equipo)

1. **Sesión A** (navegador normal): abre una función y pulsa **F7** y **F8**. Aparece "Apartamos tus asientos mientras realizas tu reserva", **sin hora**.
2. Pulsa "Continuar al pago" y **no** pagues.
3. Cierra **solo la pestaña**.
4. En la **sesión B** (otro navegador o una ventana de incógnito), abre la misma función: F7 y F8 aparecen con "×" (ocupados) y no se pueden pulsar.
5. A los 5 minutos, o a la hora o al día siguiente, en B siguen ocupados. En A, al reabrir la función, siguen con "✓" y puedes continuar al pago.
6. Comprueba la base: `npm run base -- bloqueos` lista F7 y F8 con `vence = nunca`.

### Variantes que muestran otras consecuencias

| Variante | Pasos | Resultado observable | Hallazgo |
| --- | --- | --- | --- |
| Cerrar el **navegador completo** | Igual que arriba, pero cierra todas las ventanas (o la ventana de incógnito) en el paso 3 | Al volver, A ve **sus propios asientos con "×"**: perdió la cookie y ya **no puede recuperarlos nunca** | H-07 |
| Abandonos acumulados | Varias sesiones (o una sola) seleccionan muchos asientos de una función y se van | Los "disponibles" de la función bajan hasta 0 y la ficha de la película la marca **"Agotada" sin haber vendido nada** | H-08 |
| Pago en caja | Selecciona, elige "Pago en caja" y confirma; no pagues nunca | El asiento queda ocupado para siempre | H-09 |
| Pago rechazado | Paga con resultado "Rechazado" y abandona | Queda una reserva `pago_rechazado` y los asientos siguen bloqueados para siempre | H-10 |

**Cómo deshacerlo:** solo quitando los asientos desde la sesión que los bloqueó (`npm run ep01 -- --liberar` lo hace con los suyos) o borrando la base (`.data/cinemaseat.sqlite`). No existe ningún otro mecanismo.

## Evidencia que hay que guardar

- Salida del script con horas y la línea "Cambios observados: 0".
- **Registro del servidor**: `bloqueo_creado … vence=nunca`. No aparece ninguna línea de liberación salvo `bloqueo_liberado` cuando alguien quita sus asientos.
- `npm run base -- bloqueos` antes y después del tiempo de observación.
- Capturas de A y B, con la hora visible, en el minuto 0, en el 5 y mucho después.
- Prueba automática `ESCENARIO ACORDADO (EP-01, RF-014)` en `tests/asientos.test.mjs`.

## Refinamiento y repetición

Un requisito refinado podría ser: *"La selección se mantiene 10 minutos desde el **último** cambio y se muestra el tiempo restante. Al abandonar la compra (cerrar la pestaña o 2 minutos sin actividad) se libera. Otros usuarios ven el asiento como 'en proceso', distinto de 'ocupado'. Una reserva con pago en caja vence 30 minutos antes de la función."* Con esa política, repite `npm run ep01` con los mismos asientos e intervalo: deberían aparecer líneas `← CAMBIO` cuando venza la selección.
