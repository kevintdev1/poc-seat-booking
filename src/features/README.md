# Features (Feature-Sliced Design / DDD)

Cada módulo de negocio vive encapsulado en su propia carpeta siguiendo [skills/NEXTJS_ARCHITECTURE.md](../../skills/NEXTJS_ARCHITECTURE.md):

- `catalog/` — Cartelera paginada, búsqueda, filtros y detalle de película (`CAP-01`, `EP-03`).
- `showtimes/` — Funciones, horarios, información de sala y disponibilidad derivada (`CAP-01`, `CAP-02`).
- `seats/` — Mapa de sala, sesión técnica y retenciones temporales exclusivas con TTL (`CAP-02`, `CAP-03`, `EP-01`, `EP-02`).
- `booking/` — Resumen, cálculo determinista en centavos, pago simulado y confirmación atómica (`CAP-04`).

Estructura interna estándar por feature:
`domain/` · `schemas/` · `types/` · `repositories/` · `services/` · `actions/` · `hooks/` · `components/`
