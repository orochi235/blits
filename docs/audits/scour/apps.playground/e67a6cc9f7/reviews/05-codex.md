## A failed Oswald load produces an unhandled promise rejection
- where: apps/playground/src/Playground.tsx:17 (Playground)
- scenario: The browser fails to fetch or decode Oswald → the app opens after the font request settles, but the promise returned by finally still rejects and triggers unhandledrejection. The app should handle the font failure while opening with the fallback.
- evidence: read
- severity: low
- fix: apps/playground/src/Playground.tsx
- size: line
- cause: discarded rejecting finally chain
- confidence: sure

## A failed panel import leaves the requested debug panel absent without feedback
- where: apps/playground/src/main.tsx:6 (entry point)
- scenario: Open the playground with ?panel and the browser fails to fetch the lazy panel chunk, for example after a deployment removes the chunk referenced by a cached entry script → the playground renders without the debug panel and the import raises unhandledrejection. The playground should handle the failure and surface that the requested panel could not load.
- evidence: read
- severity: low
- fix: apps/playground/src/main.tsx
- size: function
- cause: unhandled dynamic import rejection
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 2 findings, files read: 3 -->
