# Primitivas compartidas de UI

Lee primero [la guía UI](../AGENTS.md); contiene skills, reglas y verificaciones de este ámbito.

- Conserva las doce fuentes generadas en [ui/](ui/), sus variantes, atributos y semántica accesible. No regeneres ni envuelvas componentes por reorganizar carpetas.
- Los imports internos usan `@/app/ui/components/ui/...`. Las primitivas importan `cn` del paquete; [../lib/utils.ts](../lib/utils.ts) es la reexportación configurada para futuras operaciones del CLI, no un consumidor obligatorio.
- No importes SQLite, módulos de `src/server` ni configuración privada.
- No presupongas React Compiler ni cambies convenciones de terceros sin necesidad.
- Las primitivas instaladas no son pantallas de CinemaSeat. Los componentes propios (`site-shell.tsx`, `poster.tsx`, `seat-summary.tsx`) viven junto a `ui/`, usan los tokens de la guía visual y no reciben datos privados.
