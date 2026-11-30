# Pruebas HTTP

Este ámbito usa Node.js 24 y `node:test`, sin SDK ni navegadores Playwright. Sigue la [guía raíz](../AGENTS.md) y los [comandos de validación](../README.md#comprobar-y-ejecutar-producción): primero `npm run build`, después `npm test` (`node --test tests/*.test.mjs`).

- Hay 28 casos con `node:test`: 4 de salud e inicio, 3 de organización/guías/tema y 21 del recorrido (cartelera, catálogo masivo, funciones, asientos, reserva y pago). Cada prueba del recorrido nombra el RF, RN, supuesto o escenario que comprueba.
- Las pruebas del recorrido usan [helpers/isolated-server.mjs](helpers/isolated-server.mjs): un servidor por archivo con su base temporal. Pueden modificar **su propia** base temporal para simular el paso del tiempo (función iniciada, bloqueo antiguo).
- Prueba comportamiento por HTTP contra Next de producción. Para requisitos explícitos de estructura, comprueba los artefactos fuente/configuración públicos; no confundas ese contrato con acceso a almacenamiento privado.
- Usa archivos propios en el directorio temporal del sistema operativo y puertos de loopback aislados; no uses la base local ni datos ajenos.
- Garantiza cierre del servidor y limpieza de los recursos propios incluso si falla una aserción; no dejes procesos o fixtures persistentes.
- Conserva las verificaciones de estado, cabeceras y cuerpo: salud 200/503, JSON, `Cache-Control: no-store` y error genérico sin detalles internos.
- No sustituyas el comportamiento público por mocks de helpers privados de base de datos ni dependas del historial Git.
- Una prueba que demuestra un escenario acordado (por ejemplo, la doble venta) se nombra `ESCENARIO ACORDADO`; no la conviertas en una prueba de lo contrario sin un acuerdo del equipo.

Antes de diseñar futuras pruebas E2E de interfaz, exige una tarea de UI autorizada, runner y navegadores instalados, y lee [Playwright](../skills/playwright/SKILL.md). La skill no instala esas herramientas. Para TypeScript nuevo, carga [TypeScript](../skills/typescript/SKILL.md).
