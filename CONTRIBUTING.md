# Cómo colaborar

Trabajamos mediante tareas pequeñas, acuerdos explícitos y revisión entre compañeros. Comienza por [AGENTS.md](AGENTS.md); para revisar, sigue [REVIEW.md](REVIEW.md).

## Flujo de trabajo

1. Crea o toma una issue con objetivo, alcance y criterios observables de aceptación.
2. Acuerda quién implementa, quién revisa y quién valida el resultado. Rota estas responsabilidades entre los tres integrantes; el autor no sustituye la revisión de otra persona.
3. Crea una rama desde `develop` actualizada, con uno de estos prefijos: `feature/*`, `fix/*`, `docs/*` o `chore/*`. Ejemplos: `feature/15-seat-selection` y `docs/12-working-agreement`.
4. Implementa solo lo acordado, lee las instrucciones del ámbito si existen y actualiza la documentación afectada.
5. Abre un PR hacia `develop`, usando la plantilla y enlazando la issue.
6. Incluye pasos reproducibles y resultados de las comprobaciones. Solicita revisión a otra persona y resuelve las observaciones conforme a [REVIEW.md](REVIEW.md).
7. Integra en `develop` después de la aprobación ajena al autor y de las comprobaciones aplicables.
8. Para promover una versión estable, abre otro PR de `develop` hacia `main`. Revisa el conjunto integrado y su evidencia con otra persona antes de aprobar la promoción.

### Responsabilidad de cada rama

| Rama | Propósito | Entrada acordada |
| --- | --- | --- |
| `main` | Línea estable | PR de promoción desde `develop` |
| `develop` | Integración del trabajo | PR desde ramas de tarea |
| `feature/*`, `fix/*`, `docs/*`, `chore/*` | Una finalidad acotada | Se crean desde `develop` actualizada |

No se trabaja directamente en `main` ni en `develop`. El destino de los PR sigue este acuerdo aunque GitHub muestre otra rama predeterminada.

### Preparación inicial del equipo

La base de inicialización se comparte mediante `develop`, después del commit en `chore/team-bootstrap` y su integración autorizada. En un clon nuevo, selecciona `develop` siguiendo el README; para tareas posteriores, actualiza `origin/develop`. No sustituyas silenciosamente la base por `main`.

Estas son normas del equipo; las protecciones de rama y comprobaciones automáticas todavía no están configuradas. Su configuración requiere una operación aparte y acordada.

## Antes de implementar

- Distingue el propósito del README del alcance descrito en [docs/PRD.md](docs/PRD.md).
- Registra cualquier diferencia o duda en la issue antes de cambiar el alcance.
- Si el trabajo afecta un fallo didáctico, acuerda si se busca reproducirlo, documentarlo o corregirlo.
- No presupongas que un fallo sin documentar es parte de la demostración.
- Consulta las nueve skills reales bajo demanda según [AGENTS.md](AGENTS.md). Distingue instrucciones de dependencias instaladas. El recorrido de compra simulada está implementado; sus supuestos y escenarios están en `docs/decisions/` y `docs/scenarios/`.

## Cambios y commits

Mantén los PR acotados a una finalidad. Usa mensajes de commit con la forma `<tipo>: <descripción>`, por ejemplo `docs: documenta el flujo de colaboración`. Tipos habituales: `feat`, `fix`, `docs`, `test`, `refactor` y `chore`. El tipo de commit `feat` no cambia el prefijo de rama acordado `feature/*`.

No incluyas cambios ajenos, secretos ni archivos locales de herramientas que no sean necesarios para el equipo. Los enlaces generados por [skills/setup.sh](skills/setup.sh) son adaptadores locales: no los incluyas en commits. El script no modifica `.gitignore`; revisa los archivos que vas a entregar.

## Evidencia para entregar

- Criterios de aceptación comprobados y resumen del resultado.
- Rama base correcta y alcance que debe revisar la otra persona.
- Pasos para reproducir y validar el resultado.
- Pruebas ejecutadas y sus resultados, o motivo por el que no aplican o no pudieron ejecutarse.
- Capturas si ayudan a verificar un cambio visual.
- Exclusiones intencionales, riesgos, límites y trabajo pendiente explícitos.

Hay 29 casos con `node:test`: 4 de salud e inicio, 3 de organización/guías/tema y 22 del recorrido (cartelera, catálogo masivo, funciones, asientos, reserva y pago). Comprueban por HTTP los RF, los supuestos documentados y el escenario acordado de reserva simultánea; no sustituyen la revisión en navegador. Sigue los comandos reales de [ejecución y validación](README.md#comprobar-y-ejecutar-producción); `npm test` requiere build previo. Playwright y sus navegadores no están instalados.

La inicialización se prepara en `chore/team-bootstrap` y se integra en `develop`; las tareas posteriores siguen el flujo anterior. También existen comprobaciones del script de adaptadores: consulta [skills/README.md](skills/README.md). No declares pruebas o aprobaciones que no se observaron; una aprobación parcial no cubre otras unidades.
