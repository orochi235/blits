## A failed debug panel load leaves the standalone playground blank
- where: apps/playground/src/main.tsx:8 (module startup)
- scenario: Open the standalone playground with `?panel` after a deployment leaves a cached entry script pointing at a removed panel chunk → the dynamic import rejects and the app root stays empty. The playground should still render and report that the optional panel failed. Its transport already configures history in `apps/playground/src/blits/compile.ts:101`.
- evidence: read
- severity: medium
- fix: apps/playground/src/main.tsx
- size: line
- cause: app render depends on optional panel initialization succeeding
- confidence: sure

## Files read
apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx
<!-- done: 1 findings, files read: 3 -->
