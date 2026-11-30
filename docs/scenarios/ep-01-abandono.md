# EP-01 · Abandono del proceso de compra

**Si alguien entra al pago y abandona, sus asientos quedan bloqueados para siempre, también para esa persona.** Nadie más puede elegirlos y la interfaz los muestra como **"ocupados"**, aunque nunca se vendieron. Si la persona vuelve a entrar, encuentra el aviso "Saliste del proceso de compra": no puede continuar la compra, ni quitar los asientos, ni pagarlos. Es el escenario "permanencia de asientos bloqueados después de abandonar el proceso" del README.

## Por qué ocurre: los requisitos no dicen qué es abandonar

RF-014 dice: *"Los asientos seleccionados deben mantenerse disponibles para el usuario **mientras realiza su reserva**"*. No dice cuánto dura eso, ni cómo saber que la persona dejó de reservar, ni qué pasa si sale y vuelve. La aplicación lo resuelve de la forma más literal y más dura:

1. **El bloqueo no caduca nunca**, porque el sistema no sabe cuándo termina "mientras realiza su reserva".
2. **Entrar al pago** marca los asientos como `en_pago`: la persona *está realizando su reserva*.
3. **Salir del proceso de compra y volver a entrar sin pagar** ya no es "realizar su reserva": los asientos pasan a `abandonado`, bloqueados para todos, también para ella.

Esto **contradice RF-018** ("navegar entre las etapas del proceso de reserva sin perder su selección"): volver al mapa desde el pago, o recargar la página de pago, cuenta como salir. Los requisitos no dicen cuál de los dos manda.

| Requisito | Qué dice | Qué no dice (y se dejó sin resolver) |
| --- | --- | --- |
| RF-014 | "Mantenerse disponibles para el usuario mientras realiza su reserva" | Cuánto dura, cuándo se considera abandonada, qué la libera |
| RF-018 | "Navegar entre las etapas sin perder su selección" | Si volver atrás o recargar es navegar o abandonar; qué pasa si choca con RF-014 |
| RF-010 | Tres estados: disponible, ocupado, seleccionado | Cómo se ve un asiento abandonado o que otra persona está eligiendo |
| RN-004, RN-006 | Ocupado al confirmar; compra válida al pagar | Si "pago en caja" confirma y si vence alguna vez |

## Decisiones aplicadas

| Decisión | Valor | Origen |
| --- | --- | --- |
| Duración del bloqueo | **Sin caducidad.** Se guarda `vence = nunca` en `seat_holds` | Decisión del equipo (revisada el 29-11-2026; antes era un TTL de 10 minutos) |
| Abandonar | **Salir del proceso de compra y volver a entrar sin pagar.** Abrir el pago marca los asientos `en_pago`; abrir otra vez el mapa o el pago sin haber pagado los marca `abandonado` | Decisión del equipo (30-11-2026) |
| Asientos abandonados | Bloqueados para siempre y para todos. Su dueña los ve "ocupados", no puede quitarlos (`DELETE` los ignora) ni pagarlos (409 `proceso_abandonado`) | Decisión del equipo |
| Qué libera un asiento | Antes de abandonar: quitarlo o una compra aprobada. Después: solo borrar la base | Decisión del equipo |
| Pago rechazado | Los asientos vuelven a `seleccionado`: "Intentar de nuevo" no cuenta como abandono | Supuesto IA |
| Cerrar el navegador | Se pierde la cookie: la persona ya no es reconocida y ve sus asientos ocupados | Supuesto IA |
| Vista para otros | Un asiento bloqueado o abandonado se ve como "ocupado" | Supuesto IA (RF-010 literal) |

El código está en `src/server/domain.ts` (`HOLD_STATUS`, `HOLD_NEVER_EXPIRES`) y `src/server/seats.ts` (`visitPurchaseStep`). El esquema pasó a la versión 2 (columna `seat_holds.status`); las bases existentes se migran solas.

## Cómo reproducirlo

### A. En el navegador (procedimiento del equipo)

1. **Sesión A**: abre una función y pulsa **F7** y **F8**. Aparece "Apartamos tus asientos mientras realizas tu reserva", sin hora.
2. Pulsa **"Continuar al pago"**. Verás el resumen y las modalidades de pago. **No pagues.**
3. **Abandona** de cualquiera de estas formas: pulsa "Volver a los asientos", cierra la pestaña, o recarga la página.
4. En la **sesión B** (otro navegador o ventana de incógnito), abre la misma función: F7 y F8 aparecen con "×" (ocupados) y no se pueden pulsar.
5. Espera el tiempo que quieras (5 minutos, una hora): en B siguen ocupados.
6. **Vuelve a entrar en A** (abre la misma función o su pantalla de pago): aparece **"Saliste del proceso de compra. Tus asientos F7, F8 quedaron bloqueados. Ya no puedes continuar la compra ni quitarlos"**. Tus propios asientos salen con "×", no puedes pulsarlos, no aparece "Continuar al pago" y la pantalla de pago no muestra el formulario.
7. Compruébalo: `npm run base -- bloqueos` los lista con `estado = abandonado` y `vence = nunca`.

### B. Con el script (registra cada estado con su hora)

```bash
npm run build && npm start      # en una terminal: deja el registro del servidor a la vista
npm run ep01                    # en otra: observa 6 minutos, cada 30 s
npm run ep01 -- --funcion 27 --asientos F7,F8 --minutos 15 --intervalo 15
```

Salida real (30 s de observación):

```text
A selecciona F7: HTTP 201 {"seatId":213} (sin hora de vencimiento)
A selecciona F1: HTTP 201 {"seatId":207} (sin hora de vencimiento)
A entra al pago (ve el formulario de pago) y abandona el flujo
(+00:00) F7 A=seleccionado B=ocupado · F1 A=seleccionado B=ocupado
(+00:30) F7 A=seleccionado B=ocupado · F1 A=seleccionado B=ocupado
Cambios observados en 0.5 min: 0 · los asientos siguen bloqueados: el bloqueo no caduca
A vuelve al pago: ya no puede continuar: «Saliste del proceso de compra», sus asientos quedaron bloqueados
A intenta quitar F7, F1 y sigue así: F7 A=ocupado B=ocupado · F1 A=ocupado B=ocupado
A intenta pagar por la API: HTTP 409 {"error":"proceso_abandonado"}
B intenta seleccionar F7 por la API: HTTP 201 ← la API lo acepta aunque la interfaz lo muestre ocupado (ver EP-02)
Los asientos F7, F1 quedan bloqueados para siempre. Solo borrar la base los libera.
```

En el registro del servidor:

```text
[cinemaseat] bloqueo_creado funcion=16 asiento=A1 sesion=3192fc07 vence=nunca bloqueado_por_otra_sesion=no
[cinemaseat] proceso_de_compra_iniciado funcion=16 sesion=3192fc07 paso=pago
[cinemaseat] proceso_de_compra_abandonado funcion=16 sesion=3192fc07 paso=asientos motivo=volvio_a_entrar_sin_pagar
```

## Qué observar

| Pregunta de EP-01 | Respuesta en esta implementación |
| --- | --- |
| ¿Permanecen bloqueados? | **Sí, para siempre.** A los 5 minutos, a la hora y al día siguiente |
| ¿Otro usuario puede reservarlos? | Desde la interfaz, no: los ve "ocupados". Por la API sí puede bloquearlos (H-04, la vulnerabilidad de EP-02) |
| ¿El usuario original puede continuar? | **No.** Al volver a entrar ve "Saliste del proceso de compra": no puede continuar, quitarlos ni pagarlos |
| ¿Cuándo cambia cada estado? | `seleccionado` → `en_pago` al abrir el pago; `en_pago` → `abandonado` al volver a entrar sin pagar. **Nunca** por el paso del tiempo |

### Variantes que muestran otras consecuencias

| Variante | Pasos | Resultado observable | Hallazgo |
| --- | --- | --- | --- |
| "Volver a los asientos" o recargar el pago | Entra al pago y pulsa "Volver a los asientos" (o F5) | Los asientos quedan abandonados al instante: el enlace de la propia aplicación hace perderlos (contradice RF-018) | H-19 |
| Cerrar el **navegador completo** | Entra al pago y cierra todas las ventanas | Al volver, la persona ni siquiera recibe el aviso: perdió la cookie y ve sus asientos con "×" | H-07 |
| Abandonos acumulados | Una o varias sesiones seleccionan muchos asientos de una función y se van | La función queda **"Agotada" sin haber vendido nada** | H-08 |
| Pago en caja | Selecciona, elige "Pago en caja" y confirma; no pagues nunca | El asiento queda ocupado para siempre | H-09 |
| Pago rechazado | Paga con resultado "Rechazado" | Puede reintentar ("Intentar de nuevo" no cuenta como abandono), pero si sale y vuelve, los pierde | H-10 |

**Cómo deshacerlo:** antes de abandonar, quitando los asientos ("Quitar selección"). Después, **solo borrando la base** (`.data/cinemaseat.sqlite`). No existe ningún otro mecanismo.

## Evidencia que hay que guardar

- Capturas de A al volver (aviso "Saliste del proceso de compra", asientos con "×") y de B (asientos ocupados), con la hora visible.
- Salida del script, con "Cambios observados: 0", el 409 `proceso_abandonado` y el intento fallido de quitar los asientos.
- **Registro del servidor**: `proceso_de_compra_iniciado` y `proceso_de_compra_abandonado … motivo=volvio_a_entrar_sin_pagar`.
- `npm run base -- bloqueos` con `estado = abandonado`.
- Pruebas automáticas `ESCENARIO ACORDADO (EP-01, RF-014)` y `ESCENARIO ACORDADO (EP-01): quien sale del pago y vuelve a entrar…` en `tests/asientos.test.mjs`.

## Refinamiento y repetición

Un requisito refinado podría ser: *"La selección se mantiene 10 minutos desde el último cambio y se muestra el tiempo restante. Navegar entre etapas o recargar no la pierde (RF-018). Si la persona cierra la pestaña o pasa 2 minutos sin actividad, la selección se libera para todos. Otros usuarios ven esos asientos como 'en proceso', distinto de 'ocupado'. Una reserva con pago en caja vence 30 minutos antes de la función."* Con esa política, repite `npm run ep01` con los mismos asientos: deberían aparecer líneas `← CAMBIO` cuando venza la selección y A debería poder continuar al volver.
