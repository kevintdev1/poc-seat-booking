# App Router — entradas y ámbitos

Aplica la [guía raíz](../../AGENTS.md). `app` conecta rutas con áreas separadas; no mezcla UI con persistencia.

| Cambio | Guía que debes leer primero |
| --- | --- |
| Entradas page/layout o cualquier código UI | [ui/AGENTS.md](ui/AGENTS.md) |
| Route Handlers y contratos HTTP | [api/AGENTS.md](api/AGENTS.md) |
| Acceso a SQLite | [../server/AGENTS.md](../server/AGENTS.md) |

Cada `page.tsx` solo reexporta su pantalla desde `ui/`, y `layout.tsx` reexporta documento y metadata desde [ui/document.tsx](ui/document.tsx). Son entradas requeridas por Next.js, no implementaciones de UI duplicadas.

| URL | Pantalla | Requisitos |
| --- | --- | --- |
| `/` | [ui/home.tsx](ui/home.tsx) | Bienvenida |
| `/cartelera` | [ui/cartelera.tsx](ui/cartelera.tsx) | RF-001, RF-003 |
| `/peliculas/[id]` | [ui/pelicula.tsx](ui/pelicula.tsx) | RF-002, RF-004 a RF-006, RF-008 |
| `/funciones/[id]/compra` | [ui/compra.tsx](ui/compra.tsx) y [ui/checkout-form.tsx](ui/checkout-form.tsx) | RF-016 a RF-018, RF-023 a RF-025 |
| `/reservas/[codigo]` | [ui/reserva.tsx](ui/reserva.tsx) | RF-021, RF-026 |
| `/funciones/[id]` | [ui/funcion.tsx](ui/funcion.tsx) y [ui/seat-map.tsx](ui/seat-map.tsx) | RF-007, RF-009 a RF-014, RN-001 a RN-003 |

No añadas archivos especiales de ruta dentro de `ui`. Conserva `/api/health`, Node runtime y respuestas sanitizadas. No hay autenticación; cualquier URL nueva debe corresponder a un requisito y registrarse en esta tabla.
