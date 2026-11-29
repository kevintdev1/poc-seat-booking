# Pruebas de infraestructura y primera POC

Este ámbito usa Node.js 24 y `node:test`, sin SDK ni navegadores Playwright. Sigue la [guía raíz](../AGENTS.md) y los [comandos de validación](../README.md#comprobar-y-ejecutar-producción): primero `npm run build`, después `npm test` (`node --test tests/*.test.mjs`).

- La base previa contaba con siete casos de infraestructura/organización, no evidencia del recorrido de reservas. La [primera POC](../docs/decisions/primera-poc.md) autoriza pruebas públicas del catálogo, disponibilidad, compras y SSE; reporta totales y resultados realmente observados, distinguiendo HTTP, estructura y revisión en navegador.
- Prueba comportamiento por HTTP contra Next de producción. Para requisitos explícitos de estructura, comprueba los artefactos fuente/configuración públicos; no confundas ese contrato con acceso a almacenamiento privado.
- Usa archivos propios en el directorio temporal del sistema operativo y puertos de loopback aislados; no uses la base local ni datos ajenos.
- Garantiza cierre del servidor y limpieza de los recursos propios incluso si falla una aserción; no dejes procesos o fixtures persistentes.
- Conserva las verificaciones de estado, cabeceras y cuerpo: salud 200/503, JSON, `Cache-Control: no-store` y error genérico sin detalles internos.
- No sustituyas el comportamiento público por mocks de helpers privados de base de datos ni dependas del historial Git.
- Cubre las reglas acordadas: confirmación atómica sin reserva parcial, conflicto concurrente, repetición segura, fallo digital/caja sin ocupación y disponibilidad entre sesiones. La UI requiere comprobar A/B independiente, resumen, errores y selección conservada; no amplíes el producto ni inventes umbrales RNF.

El recorrido UI está autorizado, pero las pruebas automatizadas E2E con navegador requieren runner y navegadores instalados; antes de diseñarlas, lee [Playwright](../skills/playwright/SKILL.md). La skill no instala esas herramientas. Para TypeScript nuevo, carga [TypeScript](../skills/typescript/SKILL.md).
