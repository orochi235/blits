## A failed Oswald download produces an unhandled rejection
- where: apps/playground/src/Playground.tsx:17 (Playground)
- scenario: A failed Oswald font request rejects document.fonts.load. The finally callback releases the app's render gate, but its returned promise still rejects and the page emits an unhandledrejection. The app should release the gate on failure without leaving a rejected promise unhandled.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: discarded rejecting finally chain
- confidence: sure

## The standalone playground turns the debug panel on for `?panel=off`
- where: apps/playground/src/main.tsx:5 (module entry point)
- scenario: Open the standalone playground with ?panel=off to disable the debugger. The presence check still mounts it, whereas the docs-hosted playground interprets the same value as off.
- evidence: read
- severity: low
- fix:
- size: line
- cause: query parameter checked for presence only
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 2 findings, files read: 3 -->
