## A failed Oswald download triggers an unhandled promise rejection
- where: apps/playground/src/Playground.tsx:17 (Playground)
- scenario: A network error blocks the Oswald font file → the app mounts through the `.finally()` callback, but its returned promise still rejects without a handler and surfaces as an unhandled rejection on the host page. The app should mount with fallback text and handle the font load failure.
- evidence: read
- severity: low
- fix:
- size: line
- cause: discarded rejecting finally promise
- confidence: sure

## The standalone playground opens the debug panel for `?panel=off`
- where: apps/playground/src/main.tsx:5 (module entry point)
- scenario: Open the standalone playground with `?panel=off` → the presence check mounts the debugger over the playground. The site's debug panel explicitly interprets this URL as a request to keep the panel off.
- evidence: read
- severity: low
- fix:
- size: line
- cause: presence-only query check
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 2 findings, files read: 3 -->
