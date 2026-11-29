---
name: nextjs-16
description: "Trigger: Next.js routing, Server Components, Server Actions, data fetching, Route Handlers. Apply Next.js 16 App Router boundaries."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0-cinemaseat.1"
---

> Adaptación local de CinemaSeat; este archivo fue modificado respecto de la instrucción recibida. Se conserva la atribución de origen. Cambios y procedencia: [SOURCES.md](../SOURCES.md).

## Activation Contract

Load when creating or reviewing Next.js App Router routes, rendering, server mutations or request handlers. Treat Next.js 16 as the reference; verify installed versions before applying APIs.

## Hard Rules

- Default to Server Components; add `"use client"` only at interactive/browser boundaries. Server Components may be async; they are not automatically async functions.
- Keep database access server-only. Validate all untrusted inputs and enforce applicable authorization in every server entry point; a directive is not access control.
- Await request APIs: `cookies()`, `headers()`, `params` and page `searchParams`. Do not copy synchronous examples from earlier versions.
- Use `proxy.ts` rather than deprecated `middleware.ts` for new Next.js 16 interception only when required. Do not add speculative auth or proxy scaffolding.
- Run SQLite operations in Node.js with writable persistent storage; never expose the database to Client Components or assume Edge/static export supports this backend.
- Do not install packages, choose an ORM, enable React Compiler or invent project directories without an agreed scaffold task.

## Decision Gates

| Need | Use |
| --- | --- |
| Render/read server data | Server Component; keep client props serializable |
| UI mutation | Server Action with server validation and explicit result/error handling |
| HTTP endpoint | Route Handler with validated input and explicit response/status |
| Hooks, events, browser APIs | Narrow Client Component |
| Fresh availability | Agreed freshness policy; do not assume caching or revalidation provides realtime |

## Execution Steps

1. Inspect actual dependencies, configuration and applicable requirements; record unresolved choices.
2. Select the smallest server/client boundary and validate inputs on the server.
3. Preserve routing conventions; await dynamic APIs. Invalidate affected data after successful mutations according to the agreed policy.
4. Verify success, invalid input, error and concurrency behavior relevant to the agreed scenario; report only executed checks.

## Output Contract

Return affected routes/files, runtime and boundary decisions, checks performed and unresolved requirements. Do not claim a functioning application from documentation alone.

## References

- [App Router and version-16 guidance](references/app-router.md)
- [Provenance and local adaptations](../SOURCES.md)
