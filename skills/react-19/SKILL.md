---
name: react-19
description: "Trigger: React 19 components, hooks, forms, refs, optimization. Apply server/client boundaries and verify React Compiler configuration."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0-cinemaseat.1"
---

> Adaptación local de CinemaSeat; este archivo fue modificado respecto de la instrucción recibida. Se conserva la atribución de origen. Cambios y procedencia: [SOURCES.md](../SOURCES.md).

## Activation Contract

Load when writing or reviewing React components, hooks, forms, refs or rendering optimizations. Check the actual React version and compiler configuration before using version-specific features.

## Hard Rules

- Do not assume React Compiler is enabled. Inspect the actual `reactCompiler` configuration and applicable build tooling; CinemaSeat has none configured yet. Do not enable it or install its dependencies implicitly.
- With Compiler enabled for the affected code, prefer compiler optimization and avoid redundant manual `useMemo`, `useCallback` or `memo` for performance. Preserve code whose semantics require further investigation.
- Without Compiler, manual memoization is allowed when justified by measured cost or referential stability. Do not ban it globally or add it automatically.
- Prefer named React imports. Keep existing third-party/shadcn source conventions unless a change is required by the task.
- In Next.js App Router, default to Server Components. Use `"use client"` for state/effects, event handlers and browser APIs; never import database modules into that boundary.
- Follow hook rules. Use `use()` for supported promise/context reads, with Suspense/error handling as needed; do not create uncached promises during client render.
- Validate server mutations independently of client form validation.

## Decision Gates

| Need | Action |
| --- | --- |
| Server data without interaction | Read in a Server Component |
| Interactive UI | Isolate a Client Component |
| Form pending/result state | Consider `useActionState` with matching action signature |
| React 19 ref forwarding | Prefer a typed `ref` prop for new components; do not rewrite existing `forwardRef` gratuitously |
| Optimization | Check Compiler status first, then measure |

## Execution Steps

1. Read applicable requirements and inspect configuration; identify server/client boundaries.
2. Use stable keys, typed props and minimal local state. Avoid effects for values derivable during render.
3. For `useActionState`, use an action accepting `(previousState, payload)` and returning the next state; wire the returned action to the form and show pending/error outcomes.
4. Check relevant interactions, loading, errors and rendering behavior with available tests; report missing tooling rather than inventing results.

## Output Contract

Return changed components, boundary decisions, observed Compiler status, checks executed and remaining limitations.

## References

- [Next.js server/client guidance](../nextjs-16/references/app-router.md)
- [Provenance and local adaptations](../SOURCES.md)
