## A failed Oswald download raises an unhandled promise rejection
- where: apps/playground/src/Playground.tsx:17 (Playground)
- scenario: A browser fails to download Oswald, for example on a flaky connection. The finally callback allows the app to render with fallback glyphs, but the promise returned by finally still rejects and reaches the window as an unhandled rejection. The fallback path should handle the font failure.
- evidence: read
- severity: low
- fix: apps/playground/src/Playground.tsx
- size: line
- cause: finally preserves the rejection
- confidence: sure

## A slow diagram font download blocks the entire playground
- where: apps/playground/src/Playground.tsx:26 (Playground)
- scenario: Open the playground with an empty font cache on a slow connection. While Oswald is loading, the page renders no playground controls, editor, or stage. Only drawing the diagram's Oswald glyphs needs to wait for the font.
- evidence: read
- severity: low
- fix: apps/playground/src/Playground.tsx, apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: font readiness gates the entire app
- confidence: sure

## The standalone playground opens the debug panel for `?panel=off`
- where: apps/playground/src/main.tsx:5 (module initialization)
- scenario: Visit the standalone playground with `?panel=off`, the site's documented URL for turning the panel off. The parameter is present, so the standalone entry point mounts the panel instead.
- evidence: read
- severity: low
- fix: apps/playground/src/main.tsx
- size: line
- cause: the condition ignores the parameter value
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 3 findings, files read: 3 -->
