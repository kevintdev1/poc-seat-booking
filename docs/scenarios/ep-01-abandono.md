# EP-01 · Abandono del proceso de compra

**Si alguien abandona la compra, sus asientos quedan bloqueados para los demás durante 10 minutos.** Después se liberan solos. Durante ese tiempo nadie lo ve como "bloqueado": la interfaz lo muestra como **"ocupado"**. Y si la persona cierra el navegador completo, pierde su propia selección y tampoco puede recuperarla.

| Requisito | Qué dice | Qué le falta |
| --- | --- | --- |
| RF-014 | "Los asientos seleccionados deben mantenerse disponibles para el usuario **mientras realiza su reserva**" | Cuándo se considera que dejó de reservar, cuánto dura y qué pasa al abandonar |
| RF-018 | "Navegar entre las etapas sin perder su selección" | Si eso incluye cerrar la pestaña o el navegador |
| RF-010 | Tres estados: disponible, ocupado, seleccionado | Cómo se muestra un asiento que otra persona está eligiendo |
| RN-004, RN-006 | Ocupado al confirmar; compra válida al pagar | Si "pago en caja" confirma y si vence alguna vez |

## Decisiones aplicadas

| Decisión | Valor | Origen |
| --- | --- | --- |
| Duración del bloqueo | **10 minutos** por asiento, contados desde que se pulsa | Decisión del equipo |
| Liberación | Automática al vencer: el asiento deja de contarse, sin ningún proceso de limpieza | Decisión del equipo |
| Abandono | Cerrar la pestaña **no** libera nada; no hay detección de abandono | Supuesto IA |
| Renovación | Pulsar otro asiento **no** renueva los anteriores: cada asiento vence por su cuenta | Supuesto IA |
| Identidad | Cookie de sesión sin duración: se conserva al cerrar la pestaña y se pierde al cerrar el navegador | Supuesto IA |
| Vista para otros | Un asiento bloqueado por otra persona se ve como "ocupado" | Supuesto IA (RF-010 literal) |

## Cómo reproducirlo

### A. Con el script (registra cuándo cambia cada estado)

```bash
npm run build && npm start      # en una terminal
npm run ep01                    # en otra: observa 11 minutos, cada 30 s
npm run ep01 -- --funcion 27 --asientos F7,F8 --minutos 12 --intervalo 15
```

La sesión A selecciona F7 y F8, abre la pantalla de pago y abandona. El script consulta cada 30 s cómo ven esos asientos **A** (el usuario original) y **B** (otra persona), y marca `← CAMBIO` cuando algo cambia. Al final comprueba si A puede retomar el pago y si B puede quedarse con el asiento.

Salida esperada, resumida:

```text
(+00:00) F7 A=seleccionado B=ocupado · F8 A=seleccionado B=ocupado
(+05:00) F7 A=seleccionado B=ocupado · F8 A=seleccionado B=ocupado      ← a los 5 min siguen bloqueados
(+10:00) F7 A=disponible B=disponible · F8 A=disponible B=disponible  ← CAMBIO: vencieron
A vuelve al pago: ya no tiene asientos (selección vencida)
B intenta seleccionar F7 por la API: HTTP 201
```

### B. En el navegador (sigue el procedimiento de EP-01)

1. **Sesión A** (navegador normal): abre una función, pulsa F7 y F8 y anota la hora de "Apartamos tus asientos hasta las…".
2. "Continuar al pago" y **no** pagues.
3. Cierra **solo la pestaña**.
4. Durante esos minutos, en la **sesión B** (otro navegador o una ventana de incógnito), abre la misma función: F7 y F8 aparecen como "×" ocupados y no se pueden pulsar.
5. A los 5 minutos, reabre la función en A: F7 y F8 siguen en "✓" y puedes continuar al pago.
6. Pasados 10 minutos desde que pulsaste cada asiento, B los ve disponibles **sin recargar** (el mapa se consulta cada 5 s). En A, la pantalla de pago dice "No tienes asientos seleccionados".

### Variantes que muestran otras consecuencias

| Variante | Pasos | Resultado observable |
| --- | --- | --- |
| Cerrar el **navegador completo** | Igual que arriba, pero cierra todas las ventanas en el paso 3 | Al volver, A ve **sus propios asientos como "×" ocupados**: perdió la cookie y no puede recuperarlos durante 10 minutos |
| Selección escalonada | Pulsa F7, espera 6 minutos, pulsa F8 y espera otros 5 | La pantalla de pago solo muestra F8: **se paga una parte de lo elegido sin aviso** |
| Pago en caja | Selecciona, elige "Pago en caja" y confirma; no pagues nunca | El asiento queda ocupado **para siempre**: no hay vencimiento ni cancelación |
| Pago rechazado | Paga con resultado "Rechazado" y abandona | Queda una reserva `pago_rechazado` y los asientos siguen bloqueados hasta su TTL |

## Evidencia que hay que guardar

- Salida del script con horas y marcas `← CAMBIO`.
- **Registro del servidor**: `bloqueo_creado … vence=<hora>` dice exactamente cuándo debería liberarse cada asiento. El vencimiento **no** genera ninguna línea: el asiento deja de contar cuando alguien lo consulta.
- Capturas de A y B con hora visible en el minuto 0, en el 5 y después del 10.

## Refinamiento y repetición

Un requisito refinado podría ser: *"La selección se mantiene 10 minutos desde el **último** cambio y se muestra el tiempo restante. Al abandonar la compra (cerrar la pestaña o 2 minutos sin actividad) se libera. Otros usuarios ven el asiento como 'en proceso', distinto de 'ocupado'. Una reserva con pago en caja vence 30 minutos antes de la función."* Con esa política, repite `npm run ep01` con los mismos asientos e intervalo y compara las líneas `← CAMBIO`.
