---
name: cinemaseat-sqlite
description: "Trigger: SQLite, node:sqlite, conexión y persistencia CinemaSeat. Mantén acceso exclusivo del servidor y errores públicos seguros."
license: NOASSERTION
metadata:
  author: "CinemaSeat"
  version: "1.0"
---

## Activation Contract

Carga al modificar conexiones, configuración o consultas SQLite de CinemaSeat.

## Hard Rules

- Usa `node:sqlite` en Node.js 24.21, con `server-only`; nunca cliente, Edge ni exportación estática.
- Abre bajo demanda, ejecuta la comprobación real y cierra en `finally`; no abras durante imports/build.
- Conserva archivos persistentes fuera de `public/`. Acepta rutas solo desde configuración confiable; rechaza valores vacíos.
- No expongas rutas ni excepciones por HTTP; evita caché en salud.
- Parametriza todos los valores. El esquema, el bloqueo sin caducidad y la concurrencia acordados están en [supuestos IA](../../docs/decisions/supuestos-ia.md); no inventes otros ni una política WAL.
- Trata `NOASSERTION` como ausencia de una licencia de proyecto elegida, no como una concesión.

## Decision Gates

- ¿Solo salud técnica? Usa `SELECT 1`, sin tablas ni escrituras de negocio.
- ¿Datos de negocio? Usa `withDatabase`, que garantiza esquema y datos de demostración.
- ¿Cambian reglas, concurrencia, driver o despliegue? Detente y solicita acuerdo verificable.

## Execution Steps

1. Lee el ámbito y contrasta el objetivo con los requisitos.
2. Mantén la ruta predeterminada sin exigir archivo de entorno.
3. Verifica mediante HTTP éxito repetido y fallo aislado, sin modificar datos locales.
4. Comprueba límites servidor/cliente y respuestas sanitizadas.

## Output Contract

Devuelve archivos, comprobaciones observadas y decisiones pendientes; no declares requisitos de producto implementados.

## References

- [Conexión](../../src/server/db.ts)
- [Ámbito servidor](../../src/server/AGENTS.md)
- [PRD](../../docs/PRD.md)
- [RF](../../docs/RF.md)
- [RNF](../../docs/RNF.md)
