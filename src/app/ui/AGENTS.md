# CinemaSeat UI — reglas para agentes

> **Referencia de skills**: carga patrones detallados solo cuando correspondan.
>
> - [TypeScript](../../../skills/typescript/SKILL.md): tipos e importaciones.
> - [React 19](../../../skills/react-19/SKILL.md): componentes y fronteras cliente.
> - [Next.js 16](../../../skills/nextjs-16/SKILL.md): App Router y renderizado.
> - [Tailwind 4](../../../skills/tailwind-4/SKILL.md): composición de clases.
> - [frontend-design](../../../skills/frontend-design/SKILL.md): diseño visual autorizado.
> - [Playwright](../../../skills/playwright/SKILL.md): futuras pruebas E2E; runner aún no instalado.
>
> **Revisión**: [REVIEW.md](../../../REVIEW.md). Aplica también la [guía raíz](../../../AGENTS.md).

## Auto-invoke Skills

Lee la skill completa ANTES de realizar la acción. No es una ejecución automática.

| Acción | Skill |
| --- | --- |
| Crear o modificar TypeScript | `typescript` |
| Modificar componentes o fronteras cliente | `react-19` |
| Modificar entradas, layouts o renderizado App Router | `nextjs-16` |
| Modificar estilos Tailwind | `tailwind-4` |
| Diseñar una interfaz expresamente autorizada | `frontend-design` |
| Escribir E2E cuando exista runner configurado | `playwright` |

## REGLAS CRÍTICAS — NO NEGOCIABLES

### Alcance y React
- **Laboratorio local, no producción, solo `feature/poc-mario`:** aplicar [decisión vigente](../../../docs/decisions/laboratorio-experimental.md) y [pasos A/B](../../../docs/scenarios/laboratorio-experimental.md), no garantías históricas. Banner inequívoco, selector escenario 1/2/3 y 10/50 antes de A/B. Solo películas reales, sin sección Primera POC.
- Caso 1 persiste selección: dueño activo opera; inicio/cierre abandona, nueva visita crea flowId UUID solo memoria, sin recuperación. Mostrar bloqueado también al antiguo dueño A y a B, sin quitar/retomar/pagar, TTL o liberación automática.
- Caso 2: misma función/asiento para A/B, ambos abren modal y validan libres antes de pagar; validación sin bloqueo, luego dos éxitos con recibos/contador conservados. Sin SSE/polling/refresco automático durante carrera; eventos devuelve 409 JSON. Fuera de carrera mantener SSE e impedir doble asignación.
- Caso 3: todas las 10/50 tarjetas sin paginación/virtualización/infinite scroll. Medir costes reales, sin timers/throttling/falsa CPU ni promesa de lentitud. No opción 120.
- Conservar modal previo y perfil ficticio solo frontend, nunca enviado/persistido. Abrir el modal de carrera valida sin bloquear; cancelarlo no compra ni inicia otra validación y conserva la selección activa (caso 1 ya persistida); solo botón final compra, solo éxito confirma. Mantener idempotencia, errores y precios servidor. Pruebas/QA nuevas pendientes; 30/30 histórico no valida laboratorio.
- Usa Server Components por defecto; añade `"use client"` solo para interacción o APIs del navegador.
- React Compiler no está configurado. No copies la prohibición de memoización de Prowler ni la presentes como regla lint local.
- Prefiere imports nombrados en código propio; conserva las convenciones generadas de shadcn sin refactorizarlas por estilo.

### Estilos y componentes
- Mantén la prohibición de recursos de terceros salvo la excepción humana para carteles locales reales del catálogo 10/50 con fuente identificada en esta demo local. No añadas marcas/logotipos ni otros activos externos; atribución no implica licencia de redistribución. La [fuente documentada](../../../docs/sources/cartelera-multicines.md) distingue ocho títulos oficiales Scala y diez en CineYa CCI al 29 de noviembre de 2026; los dos solo secundarios mantienen clasificación «No verificada», sin afirmar vigencia posterior ni cartelera oficial completa; la [ampliación estática de 50](../../../docs/sources/catalogo-experimental-50.md) está entregada, incluye cuarenta históricos secundarios con clasificación «No verificada»; correspondencia integrada pendiente, no cartelera actual; conserva alternativa accesible ante fallo de imagen.
- Conserva variantes, atributos y accesibilidad de las primitivas. No regeneres componentes ni cambies dependencias para moverlos.
- [globals.css](globals.css) aplica la paleta oscura y fuentes de sistema de la [guía visual](../../../design/system.md) a las variables shadcn. Conserva imports, aliases `@theme inline`, bloques `:root`/`.dark` y estilos base; no inventes otra paleta. Los roles auxiliares reutilizan los colores existentes.
- Las primitivas importan `cn` del paquete instalado; [lib/utils.ts](lib/utils.ts) lo reexporta para el alias de shadcn. No dupliques la implementación.

## DÓNDE VA EL CÓDIGO

| Código | Ubicación actual |
| --- | --- |
| Entrada del recorrido autorizado, sin ruta `/ui` | [home.tsx](home.tsx) y componentes de dominio necesarios |
| Documento HTML y metadata existentes | [document.tsx](document.tsx) |
| Estilos globales | [globals.css](globals.css) |
| Primitivas compartidas | [components/ui/](components/ui/) y su [ámbito](components/AGENTS.md) |
| Auxiliar de clases para shadcn | [lib/utils.ts](lib/utils.ts) |
| Entradas obligatorias del router | [../page.tsx](../page.tsx), [../layout.tsx](../layout.tsx): delegación, no UI duplicada |
| Contratos HTTP | [../api/](../api/AGENTS.md) |
| Persistencia exclusiva del servidor | [../../server/](../../server/AGENTS.md) |

Esta carpeta literal `ui` no es una ruta pública: no añadas `page.tsx` ni `route.ts` dentro de ella sin una tarea que autorice cambiar URLs. No crees carpetas de dominio vacías. Los imports de primitivas usan `@/app/ui/components/ui/...`; los destinos del CLI se mantienen en [components.json](../../../components.json).

## SERVIDOR Y CLIENTE

- Mantén SQLite, rutas de archivo y configuración privada fuera de la UI; los endpoints delegan en `src/server`.
- Pasa props serializables a fronteras cliente; nunca funciones del servidor como callbacks cliente ordinarios.
- Valida mutaciones en su entrada servidor; la validación cliente y la identidad A/B no conceden permisos de autenticación real.
- No presupongas autenticación, Zod, Zustand ni Server Actions de negocio: no están implementados.

## PRUEBAS

Usa el [ámbito de pruebas](../../../tests/AGENTS.md): `node:test` cubre infraestructura/organización y admite pruebas del dominio autorizado; no acredita por sí solo el recorrido visual. Comprueba estados del flujo, móvil, escritorio, teclado y texto ampliado. Cada cambio visual debe aportar evidencia de revisión en navegador y sus límites; no presupongas Playwright instalado.

## VERIFICACIÓN

| Cambio | Comprobación desde la raíz |
| --- | --- |
| TypeScript o componentes reubicados | `npm run lint`, `npm run typecheck` |
| Entradas, metadata, CSS o aliases | `npm run build`, después `npm test` |
| Guías o referencias | Enlaces locales, skills disponibles y correspondencia con archivos reales |
| UI visible nueva | Verificación de navegador aplicable; no declarar cobertura Playwright inexistente |

Reporta resultados reales y límites. No añadas exclusiones de lint para hacer pasar una reubicación.

## COMANDOS

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
npm test
```

Ejecuta desde la raíz; `npm start` sirve el build, no se inicia simultáneamente con desarrollo en el mismo puerto.

Estructura de referencia: [Prowler UI/AGENTS.md](https://github.com/prowler-cloud/prowler/blob/master/ui/AGENTS.md). Se adaptan sus secciones, no sus dependencias, overlay Cloud ni reglas lint.
