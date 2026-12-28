## A debug panel startup failure leaves the standalone playground blank
- where: apps/playground/src/main.tsx:8 (module entry)
- scenario: Open the standalone playground with `?panel` after a deployment has replaced the cached page's panel chunk → the dynamic import rejects and the playground never renders, even though its own code has loaded. A panel startup failure should still leave the editor usable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: editor render gated on optional panel success
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 1 findings, files read: 3 -->
