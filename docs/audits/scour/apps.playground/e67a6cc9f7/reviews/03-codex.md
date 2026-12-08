## A failed Oswald download produces an unhandled promise rejection
- where: apps/playground/src/Playground.tsx:17 (Playground)
- scenario: Block the Oswald font request and open the standalone playground or the docs playground. The app mounts after the failure, but the browser also emits an unhandled rejection. The fallback should mount with the font failure handled.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: finally preserves the rejection on the discarded promise
- confidence: sure

## The standalone playground opens the debugger for `?panel=off`
- where: apps/playground/src/main.tsx:5 (module bootstrap)
- scenario: Open the docs playground with `?panel=off` and the debugger stays closed. Open the standalone playground with the same query and the debugger mounts because the entry point checks only for the key. The explicit off value should disable it in both entry points.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: query check ignores the panel parameter value
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 2 findings, files read: 3 -->
