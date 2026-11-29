# Cómo revisar cambios

La revisión comprueba el objetivo acordado y protege el propósito didáctico del proyecto. Lee la issue, [AGENTS.md](AGENTS.md) y las instrucciones del ámbito afectado, si existen.

## Ruta de revisión

1. Confirma el objetivo, el alcance y los criterios de aceptación de la issue.
2. Confirma la base: las ramas de tarea van a `develop`; la promoción estable va de `develop` a `main`, según [CONTRIBUTING.md](CONTRIBUTING.md). Compara los cambios con esa base y evita pedir arreglos ajenos al PR.
3. Sigue los pasos de validación y comprueba la evidencia aportada.
4. Verifica que la documentación afectada permanezca coherente.
5. Expón riesgos y límites antes de aprobar.

## Escenarios didácticos

Distingue una regresión accidental de un comportamiento deliberado y acordado para la demostración. No exijas corregir este último fuera del alcance de la issue. Si la intención no está documentada, pregunta: no asumas que el fallo es educativo.

Los cambios de requisitos o del comportamiento de referencia necesitan acuerdo explícito del equipo.

## Clasificación de observaciones

| Categoría | Evidencia necesaria | Tratamiento |
| --- | --- | --- |
| Defecto | Ubicación, pasos o razonamiento verificable y consecuencia concreta | Resolver antes de integrar o documentar la aceptación explícita del equipo |
| Convención | Regla acordada y ubicación del incumplimiento | Resolver o acordar una excepción explícita en el PR |
| Sugerencia | Mejora opcional que no incumple los acuerdos | No bloquea la integración |
| Pregunta | Incertidumbre que requiere aclaración | Si afecta la aceptación o seguridad del cambio, resolver antes de integrar |

No presentes preferencias como defectos. Reporta problemas preexistentes por separado, sin convertirlos automáticamente en alcance del PR.

## Antes de aprobar

- [ ] El cambio cumple el objetivo y los criterios acordados.
- [ ] La rama base respeta el flujo acordado; una promoción revisa el conjunto integrado.
- [ ] Otra persona distinta del autor revisa antes de integrar.
- [ ] La evidencia permite verificar el resultado y distingue pruebas del producto de comprobaciones de herramientas.
- [ ] Las skills propuestas no se presentan como instaladas y los adaptadores locales generados no se incluyen en el PR.
- [ ] No altera silenciosamente escenarios didácticos ni amplía el alcance.
- [ ] No incluye secretos ni cambios ajenos.
- [ ] Las observaciones bloqueantes están resueltas o cuentan con aceptación explícita.

Indica qué verificaste realmente y qué quedó sin comprobar. Una revisión aprobada no sustituye pruebas ni autoriza cambios de alcance.
