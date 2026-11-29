# App Router — entradas y ámbitos

Aplica la [guía raíz](../../AGENTS.md). `app` conecta rutas con áreas separadas; no mezcla UI con persistencia.

| Cambio | Guía que debes leer primero |
| --- | --- |
| Entradas page/layout o cualquier código UI | [ui/AGENTS.md](ui/AGENTS.md) |
| Route Handlers y contratos HTTP | [api/AGENTS.md](api/AGENTS.md) |
| Acceso a SQLite | [../server/AGENTS.md](../server/AGENTS.md) |

`page.tsx` conserva `/` y reexporta [ui/home.tsx](ui/home.tsx). `layout.tsx` reexporta documento y metadata desde [ui/document.tsx](ui/document.tsx). Son entradas requeridas por Next.js, no implementaciones de UI duplicadas.

No añadas archivos especiales de ruta dentro de `ui` sin autorizar nuevas URLs. Conserva `/api/health`, Node runtime y respuestas sanitizadas. La autorización actual permite tema oscuro e inicio mínimo de CinemaSeat; no permite flujos de reservas, autenticación ni nuevas URLs.
