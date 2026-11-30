# Pruebas de infraestructura y laboratorio experimental

> **Solo laboratorio local `feature/poc-mario`, no producción.** [Decisión vigente](../docs/decisions/laboratorio-experimental.md) y [casos A/B](../docs/scenarios/laboratorio-experimental.md). Pruebas/QA/mediciones nuevas pendientes: 30/30 anteriores son evidencia histórica, no aprobación experimental.

Este ámbito usa Node.js 24 y `node:test`, sin SDK ni navegadores Playwright. Sigue la [guía raíz](../AGENTS.md) y los [comandos de validación](../README.md#comprobar-y-ejecutar-producción): primero `npm run build`, después `npm test` (`node --test tests/*.test.mjs`).

- La base previa contaba con siete casos de infraestructura/organización, no evidencia del recorrido de reservas. La [primera POC](../docs/decisions/primera-poc.md) autoriza pruebas públicas del catálogo, disponibilidad, compras y SSE; reporta totales y resultados realmente observados, distinguiendo HTTP, estructura y revisión en navegador.
- Prueba comportamiento por HTTP contra Next de producción. Para requisitos explícitos de estructura, comprueba los artefactos fuente/configuración públicos; no confundas ese contrato con acceso a almacenamiento privado.
- Usa archivos propios en el directorio temporal del sistema operativo y puertos de loopback aislados; no uses la base local ni datos ajenos.
- Garantiza cierre del servidor y limpieza de los recursos propios incluso si falla una aserción; no dejes procesos o fixtures persistentes.
- Conserva las verificaciones de estado, cabeceras y cuerpo: salud 200/503, JSON, `Cache-Control: no-store` y error genérico sin detalles internos.
- No sustituyas el comportamiento público por mocks de helpers privados de base de datos ni dependas del historial Git.
- Cubre caso 1: dueño activo opera; tras inicio/cierre nueva visita A y B bloqueadas en mismo asiento, sin retomar/quitar/pagar, TTL o recuperación. Caso 2: A/B validan sin bloqueo antes de confirmar, dos 201 y recibos distintos con contador 2; eventos race 409 JSON, sin SSE/polling de compra. Fuera de race conflicto, no doble asignación.
- Mantén repetición segura del mismo UUID/cuerpo, contenido distinto en misma clave rechazado, pago fallido sin confirmación, precios servidor/entradas exactas/errores sanitizados. Perfil dummy solo UI, no payload. Caso 3 cuenta 10/50 tarjetas completas sin paginación/virtualización; medir costes reales sin timers/throttling ni umbrales inventados. Verificar aislamiento: nunca base normal o ajena, sin reset público. QA de navegador, fuentes de 50 e inicialización requieren evidencia nueva separada.

El recorrido UI está autorizado, pero las pruebas automatizadas E2E con navegador requieren runner y navegadores instalados; antes de diseñarlas, lee [Playwright](../skills/playwright/SKILL.md). La skill no instala esas herramientas. Para TypeScript nuevo, carga [TypeScript](../skills/typescript/SKILL.md).
