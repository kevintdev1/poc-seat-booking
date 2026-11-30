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
- La autorización cubre el recorrido de compra simulada de los RF, leído literalmente; los supuestos están en [docs/decisions](../../../docs/decisions/supuestos-ia.md). No añadas autenticación ni enlaces a pantallas inexistentes.
- Usa Server Components por defecto; añade `"use client"` solo para interacción o APIs del navegador.
- React Compiler no está configurado. No copies la prohibición de memoización de Prowler ni la presentes como regla lint local.
- Prefiere imports nombrados en código propio; conserva las convenciones generadas de shadcn sin refactorizarlas por estilo.

### Estilos y componentes
- Conserva variantes, atributos y accesibilidad de las primitivas. No regeneres componentes ni cambies dependencias para moverlos.
- [globals.css](globals.css) aplica la paleta oscura y fuentes de sistema de la [guía visual](../../../design/system.md) a las variables shadcn. Conserva imports, aliases `@theme inline`, bloques `:root`/`.dark` y estilos base; no inventes otra paleta. Los roles auxiliares reutilizan los colores existentes.
- Las primitivas importan `cn` del paquete instalado; [lib/utils.ts](lib/utils.ts) lo reexporta para el alias de shadcn. No dupliques la implementación.

## DÓNDE VA EL CÓDIGO

| Código | Ubicación actual |
| --- | --- |
| Pantallas del recorrido (una por URL) | [home.tsx](home.tsx), [cartelera.tsx](cartelera.tsx), [pelicula.tsx](pelicula.tsx), [funcion.tsx](funcion.tsx); mapa interactivo en [seat-map.tsx](seat-map.tsx) (Client Component con *polling*), [compra.tsx](compra.tsx) con [checkout-form.tsx](checkout-form.tsx) y [reserva.tsx](reserva.tsx) |
| Componentes propios de CinemaSeat | [components/](components/AGENTS.md): `site-shell.tsx`, `poster.tsx`, `seat-summary.tsx` |
| Formatos de precio, fecha e ids | [lib/format.ts](lib/format.ts) |
| Documento HTML y metadata existentes | [document.tsx](document.tsx) |
| Estilos globales | [globals.css](globals.css) |
| Primitivas compartidas | [components/ui/](components/ui/) y su [ámbito](components/AGENTS.md) |
| Auxiliar de clases para shadcn | [lib/utils.ts](lib/utils.ts) |
| Entradas obligatorias del router | [../page.tsx](../page.tsx), [../layout.tsx](../layout.tsx): delegación, no UI duplicada |
| Contratos HTTP | [../api/](../api/AGENTS.md) |
| Persistencia exclusiva del servidor | [../../server/](../../server/AGENTS.md) |

Esta carpeta literal `ui` no es una ruta pública: no añadas `page.tsx` ni `route.ts` dentro de ella sin una tarea que autorice cambiar URLs. No crees carpetas de dominio vacías. Los imports de primitivas usan `@/app/ui/components/ui/...`; los destinos del CLI se mantienen en [components.json](../../../components.json).

## SERVIDOR Y CLIENTE

- Mantén SQLite, rutas de archivo y configuración privada fuera de la UI. Los Server Components leen datos con las funciones de `src/server`; los Client Components usan `src/app/api`.
- Las pantallas con datos llaman a `await connection()` para no abrir la base durante el build.
- Pasa props serializables a fronteras cliente; nunca funciones del servidor como callbacks cliente ordinarios.
- Valida futuras mutaciones en su entrada servidor; la validación cliente no concede permisos.
- No presupongas autenticación, Zod, Zustand ni Server Actions de negocio: no están implementados.

## PRUEBAS

Usa el [ámbito de pruebas](../../../tests/AGENTS.md). Las pruebas son HTTP con `node:test`: comprueban el HTML renderizado y la API, no la interacción en navegador. Si se autoriza una modificación visual, acuerda y comprueba sus estados y accesibilidad; el tema y la bienvenida actuales deben comprobarse en móvil, escritorio, teclado y texto ampliado.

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
