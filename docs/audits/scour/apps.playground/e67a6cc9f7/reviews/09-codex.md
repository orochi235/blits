## A failed debug panel load prevents the standalone playground from opening
- where: apps/playground/src/main.tsx:8 (standalone bootstrap)
- scenario: Open the standalone playground with `?panel` after a deployment while the browser still has the previous entry module and its lazy panel chunk is gone. The import rejects and the root stays blank because the only render on this path is in the success callback. The playground should still render when its optional panel fails to load. A synchronous throw from `mount()` also skips that render.
- evidence: read
- severity: medium
- fix: apps/playground/src/main.tsx
- size: line
- cause: app render gated on successful optional panel setup
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 1 findings, files read: 3 -->
