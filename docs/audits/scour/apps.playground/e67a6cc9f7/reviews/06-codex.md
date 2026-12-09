## A debug-panel module load failure can prevent the standalone editor from rendering
- where: apps/playground/src/Playground.tsx:3 (Playground)
- scenario: Start the standalone Vite dev server and open the editor while the request for the debug panel's mount module or one of its debugger-only dependencies fails. The editor goes blank even with `?panel=off`. Static editor imports such as `Inspector.tsx` load the panel package's barrel, which re-exports `./mount.js`; Vite serves that barrel as source in development, so its static graph must load before `main.tsx` can run its dynamic import or render the editor. The editor should start with the panel off, and show its failure message when the panel was requested.
- evidence: read
- severity: medium
- fix: packages/panel/package.json, apps/playground/vite.config.ts, site/astro.config.mjs, apps/playground/src/app/Inspector.tsx, apps/playground/src/app/ReadBack.tsx, apps/playground/src/widgets/MixerDesk/MixerDesk.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: design
- cause: static editor imports share the debugger's entry point
- confidence: sure

## Files read

apps/playground/src/Playground.tsx
apps/playground/src/icons.gen.ts
apps/playground/src/main.tsx

<!-- done: 1 findings, files read: 3 -->
