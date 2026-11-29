# Pruebas HTTP de infraestructura

Este ámbito usa Node.js 24 y `node:test`, sin SDK ni navegadores Playwright. Sigue la [guía raíz](../AGENTS.md) y los [comandos de validación](../README.md#comprobar-y-ejecutar-producción): primero `npm run build`, después `npm test` (`node --test tests/*.test.mjs`).

- Los siete casos actuales incluyen cuatro HTTP (documento HTML, salud repetida, fallo aislado, inicio/metadata y `/ui` no público) y tres de organización/guías/tema. No son pruebas del recorrido de reservas.
- Prueba comportamiento por HTTP contra Next de producción. Para requisitos explícitos de estructura, comprueba los artefactos fuente/configuración públicos; no confundas ese contrato con acceso a almacenamiento privado.
- Usa archivos propios en el directorio temporal del sistema operativo y puertos de loopback aislados; no uses la base local ni datos ajenos.
- Garantiza cierre del servidor y limpieza de los recursos propios incluso si falla una aserción; no dejes procesos o fixtures persistentes.
- Conserva las verificaciones de estado, cabeceras y cuerpo: salud 200/503, JSON, `Cache-Control: no-store` y error genérico sin detalles internos.
- No sustituyas el comportamiento público por mocks de helpers privados de base de datos ni dependas del historial Git.
- No añadas reglas de negocio ni casos de UI para ampliar silenciosamente esta entrega.

Antes de diseñar futuras pruebas E2E de interfaz, exige una tarea de UI autorizada, runner y navegadores instalados, y lee [Playwright](../skills/playwright/SKILL.md). La skill no instala esas herramientas. Para TypeScript nuevo, carga [TypeScript](../skills/typescript/SKILL.md).
