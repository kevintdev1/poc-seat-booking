# Guía de demostración: qué falla y por qué

**CinemaSeat se construyó leyendo literalmente los requisitos y rellenando cada hueco con un supuesto.** El resultado funciona en el recorrido feliz, pero vende el mismo asiento dos veces, bloquea asientos de quien se va, ofrece películas que no se pueden reservar y envía 8,5 MB para mostrar la cartelera. Esta guía reúne cada hallazgo con su requisito de origen, cómo reproducirlo y qué evidencia guardar.

> **Versión para presentar:** [guía HTML con capturas](../presentacion/guia-cinemaseat.html), que incluye ramas, datos, mediciones y estos hallazgos con pasos detallados.

> Nota metodológica del equipo: una especificación incompleta no prueba por sí sola un defecto. Cada hallazgo se sustenta con una medición o una decisión documentada.

## Preparación (una vez)

```bash
npm ci
npm run build
npm start                 # http://localhost:3000 — deja esta terminal visible: muestra el registro [cinemaseat]
```

- Para las pruebas con dos personas usa **dos sesiones independientes**: dos navegadores distintos, o una ventana normal y otra de incógnito.
- Para empezar con datos limpios, detén el servidor y borra `.data/cinemaseat.sqlite`.
- Los scripts `npm run ep01` y `npm run ep02` actúan contra el servidor en marcha y crean datos reales en su base. `npm run ep03` arranca sus propios servidores con bases temporales.

## Escenarios del equipo

| Escenario | Qué demuestra | Cómo se reproduce | Documento |
| --- | --- | --- | --- |
| **EP-01** Abandono del proceso | Los asientos de quien entra al pago y abandona quedan bloqueados **para siempre**, también para esa persona: al volver no puede continuar ni quitarlos | `npm run ep01` o dos navegadores | [ep-01-abandono.md](ep-01-abandono.md) |
| **EP-02** Selección concurrente | Dos sesiones seleccionan el mismo asiento y **las dos lo compran**, aunque paguen con horas de diferencia | `npm run ep02` o dos navegadores | [ep-02-seleccion-concurrente.md](ep-02-seleccion-concurrente.md) |
| **EP-03** Catálogo sin paginación | 5.000 películas en una sola página: 8,5 MB de HTML y tiempo lineal con el volumen | `npm run ep03` o DevTools | [ep-03-catalogo-sin-paginacion.md](ep-03-catalogo-sin-paginacion.md) |

## Todos los hallazgos

Cada fila es una consecuencia observable de un requisito ambiguo. **Tipo**: *acordado* = el equipo eligió reproducirlo; *supuesto* = la IA rellenó el hueco y la consecuencia aparece sola.

### Concurrencia e integridad

| # | Hallazgo | Requisito de origen | Tipo | Cómo verlo |
| --- | --- | --- | --- | --- |
| H-01 | **El mismo asiento se vende dos veces**, aunque la segunda persona pague mucho después | RN-002 no dice cuándo se comprueba; RNF-005 y RNF-007 sin criterio verificable | Acordado | EP-02: dos navegadores o `npm run ep02 -- --modo secuencial` |
| H-02 | Dos personas ven el mismo asiento como "✓ seleccionado" | RF-014 "disponibles **para el usuario**" no exige exclusividad | Acordado | EP-02 paso 3 |
| H-03 | Los "disponibles" de la función bajan 2 por un solo asiento | RF-008 + H-02: se cuentan bloqueos, no asientos | Supuesto | Tras H-02, mira "Disponibles" en `/funciones/<id>` |
| H-04 | La interfaz impide pulsar un asiento bloqueado, pero la API lo acepta | Validación solo en la lectura (*polling*) | Acordado | Final de `npm run ep01`: "la API lo acepta aunque la interfaz lo muestre ocupado" |

### Bloqueos y abandono

| # | Hallazgo | Requisito de origen | Tipo | Cómo verlo |
| --- | --- | --- | --- | --- |
| H-05 | Quien abandona deja los asientos bloqueados **para siempre** | RF-014 "mientras realiza su reserva" sin duración ni política de abandono | Acordado (sin caducidad) | EP-01 |
| H-06 | Un asiento "en proceso" se ve igual que uno vendido ("×") | RF-010 solo define tres estados | Supuesto | EP-01 paso 4 |
| H-07 | Al cerrar el navegador, la persona ve **sus** asientos como ocupados y no los recupera nunca | Identidad no definida; cookie de sesión | Supuesto | EP-01, variante "navegador completo" |
| H-08 | Una función aparece "Agotada" sin haber vendido nada: los bloqueos abandonados se acumulan | RF-014 sin caducidad + RF-008 cuenta bloqueos | Acordado + supuesto | EP-01, variante "abandonos acumulados" |
| H-09 | "Pago en caja" ocupa asientos **para siempre** | RN-004 y RN-006 no dicen si caja confirma ni cuándo vence | Supuesto | EP-01, variante "pago en caja" |
| H-10 | Un pago rechazado deja una reserva fallida y los asientos bloqueados para siempre; cada reintento crea otra reserva | RF-027 "actualizar el estado" sin estados definidos | Supuesto | Paga con "Rechazado" y mira `/reservas/<código>` |
| H-11 | Una sola persona puede bloquear la sala entera, para siempre | RN-003 "los asientos que necesite": sin límite | Supuesto | Pulsa muchas butacas en una sesión y mira la otra |

### Catálogo, búsqueda y disponibilidad

| # | Hallazgo | Requisito de origen | Tipo | Cómo verlo |
| --- | --- | --- | --- | --- |
| H-12 | La cartelera envía 5.000 películas en una página (8,5 MB sin comprimir) | RF-001 sin paginación; RNF-001/009 sin umbral | Acordado | EP-03: `npm run ep03` |
| H-13 | 4.988 películas están en cartelera pero no tienen funciones | RF-001 "disponibles" no define disponibilidad | Supuesto | `/peliculas/500`: "No quedan funciones" en todos los días |
| H-14 | Buscar "orbita" no encuentra "Órbita cero" | RF-003 "buscar" sin reglas de coincidencia | Supuesto | `/cartelera?q=orbita` |
| H-15 | Los disponibles de la ficha no se actualizan solos | RF-008 "mantener actualizada" sin mecanismo para la ficha | Supuesto | Abre `/peliculas/<id>` y compra en otra ventana: el número no cambia hasta recargar |
| H-16 | El mapa sigue consultando el servidor cada 5 s con la pestaña en segundo plano (el navegador puede espaciar las consultas) | RNF-006 "tiempo real" sin frescura ni coste | Acordado (*polling*) | DevTools → Network: una petición `asientos` cada 5 s |
| H-17 | Una fecha inválida muestra hoy sin avisar | RF-006 sin validación definida | Supuesto | `/peliculas/1?fecha=2000-01-01` |
| H-18 | Las 12 películas con funciones quedan enterradas entre 5.000 ("La última función" en la posición 2.248) y el orden pone "… 10" antes que "… 2" | RF-001 sin orden ni destacados definidos | Supuesto | Desplázate por `/cartelera` o busca el título |
| H-19 | **Salir del pago y volver bloquea tus propios asientos**: "Volver a los asientos" o recargar el pago basta para perderlos | RF-014 "mientras realiza su reserva" choca con RF-018 "navegar entre etapas sin perder su selección" | Acordado | EP-01: entra al pago y pulsa "Volver a los asientos" |

### No verificables tal como están escritos

| Requisito | Por qué no se puede comprobar |
| --- | --- |
| RNF-001, RNF-009 "rápido", "fluido" | Sin umbral ni dispositivo de referencia (ver EP-03) |
| RNF-002 "intuitiva, moderna" | Sin criterio ni prueba con usuarios |
| RNF-003, RNF-010 "dispositivos", "principales navegadores" | Sin lista de navegadores ni tamaños; no hay pruebas E2E instaladas |
| RNF-004 "seguridad de la información" | Sin datos personales definidos; la cookie no lleva `Secure` porque la POC corre en `http` |
| RNF-008 "escalable y fácil de mantener" | Sin volumen objetivo ni métrica de mantenimiento |

## Decisiones tomadas

**Del equipo** (acordadas antes de implementar):

1. Implementar los requisitos literalmente y documentar cada supuesto.
2. Bloqueo de asientos **sin caducidad**: si la persona abandona, el asiento queda bloqueado (revisada el 29-11-2026; antes, TTL de 10 minutos).
3. Concurrencia **vulnerable a propósito**: comprobar y después escribir, sin bloqueo ni restricción única.
4. Disponibilidad "en tiempo real" mediante consulta periódica cada 5 segundos.

**De la IA**: más de 30 supuestos, uno por cada hueco, con el requisito y el archivo donde se aplican, en [docs/decisions/supuestos-ia.md](../decisions/supuestos-ia.md). Los más visibles: precio por formato y tipo de asiento, cookie anónima como identidad, tres estados de asiento, sin límite de asientos, caja confirma sin vencimiento y 1.000 películas de las que solo 12 tienen funciones.

## Guion sugerido (unos 15 minutos)

1. **Recorrido feliz** (2 min): cartelera → película → función → asientos → pago → confirmación. "Funciona".
2. **EP-02 en vivo** (4 min): dos navegadores lado a lado, el mismo asiento y dos confirmaciones. Enseña el registro del servidor: las dos comprobaciones pasan antes de la primera escritura.
3. **EP-01** (3 min): enseña una salida de `npm run ep01` ya ejecutada, porque tarda 11 minutos, y la variante "navegador completo" en vivo.
4. **EP-03** (3 min): la tabla de `npm run ep03` y DevTools con *Slow 4G* sobre `/cartelera`.
5. **Cierre** (3 min): la tabla de requisitos no verificables y un requisito refinado por escenario (al final de cada documento EP).

## Registro de resultados

Para cada ejecución, copia esta fila (formato del documento de escenarios del equipo):

| Fecha | Responsable | Commit | Datos | Esperado (interpretación inicial) | Observado | Evidencia | Requisito refinado | Esfuerzo de corrección | Resultado al repetir |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | `git rev-parse --short HEAD` | | | | | | | |
