# Next.js 16: referencia para CinemaSeat

Esta guía acompaña la adaptación local de una skill originalmente dedicada a Next.js 15. No implica que se haya instalado Next.js 16 ni fijado sus dependencias. Confirma la versión efectiva durante el scaffold.

## Límites de aplicación

- `app/layout.tsx` define el layout raíz; `page.tsx` una página y `route.ts` un manejador HTTP. Crea solo rutas necesarias, no un árbol de autenticación o proveedores heredado de otro proyecto.
- Los componentes son Server Components por defecto; usa funciones `async` cuando necesites `await`. Una frontera `"use client"` incorpora su grafo de importaciones al cliente: no importes módulos de base de datos allí.
- Mantén acceso a SQLite en módulos exclusivos del servidor; usa la protección `server-only` cuando esté disponible/configurada en el scaffold. No añadas dependencias en una tarea documental.
- Una Server Action (`"use server"`) es un punto de entrada remoto: valida los datos recibidos y aplica las comprobaciones de acceso pertinentes. No conviertas directamente `FormData` o JSON sin validar en una escritura de base de datos.
- Los Route Handlers permiten exponer HTTP dentro de la misma aplicación; no requieren un backend Express separado.

## APIs de petición asíncronas

En Next.js 16, espera `cookies()` y `headers()` de `next/headers`. Las props `params` y `searchParams` de las páginas son promesas; `params` también debe esperarse en metadatos dinámicos y contexto de Route Handlers. No confundas esas props con `request.nextUrl.searchParams` de un `NextRequest`.

Ejemplo de forma de página; ilustración, no archivo existente ni ruta acordada:

```tsx
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <h1>{id}</h1>;
}
```

`proxy.ts` sustituye a `middleware.ts` (deprecado) para nuevas necesidades de interceptación en Next.js 16. No se necesita un proxy sin requisito concreto y no sustituye la validación/autorización de Actions o handlers.

## Persistencia y actualización

El backend de esta POC necesita un proceso Next.js, runtime Node.js y almacenamiento persistente escribible para SQLite. Una exportación estática no admite Server Actions ni handlers dinámicos; Edge no es el runtime de esta elección. Un despliegue con archivos efímeros o múltiples instancias aisladas requiere replantear la persistencia, no asumir que comparten el mismo archivo.

Después de una mutación, elige invalidación/refresco según los datos afectados y la política acordada. `revalidatePath` no es un mecanismo de sincronización en tiempo real ni resuelve carreras de reserva. SQLite conserva un solo escritor simultáneo incluso con WAL. TTL, transacciones de reserva, estados de pago y frescura/carga medibles siguen pendientes de especificación.

## Fuentes oficiales

- [App Router](https://nextjs.org/docs/app).
- [Migración a Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16).
- [Exportación estática y límites](https://nextjs.org/docs/app/guides/static-exports).
- [Cuándo usar SQLite](https://www.sqlite.org/whentouse.html) y [WAL](https://www.sqlite.org/wal.html).
