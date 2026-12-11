## A GPU demo can recover while Live still shows it as failed
- where: site/src/components/Live.tsx:94 (Live)
- scenario: A GPU demo reports a draw-setup failure through `failDemo`. When the device is subsequently lost, `gpuDemo` stops that failed setup, clearing `data-failed`, and mounts again. If the new device starts successfully, the stage draws again but Live keeps the old failure state, so Pause and Space stay unavailable until a manual restart or a visibility-driven rerun.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: line
- cause: failure observer ignores attribute removal
- confidence: sure

## A failed live demo can leave a blank stage after reduced motion is enabled
- where: site/src/components/Live.tsx:98 (Live)
- scenario: Open the Three.js guide in a browser without a usable WebGL context, then enable reduced motion while the failure is displayed. Live stops the run and removes its failure message, but retains the failed state and will only display Run again next to the blank stage. The explanation for why the demo cannot run should stay visible while it is in that failed state.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx, site/src/live/failure.ts
- size: function
- cause: failure state outlives its diagnostic
- confidence: sure

## A new live file inherits the previous file's manual pause
- where: site/src/components/Live.tsx:40 (Live)
- scenario: In the supported same-island file switch exercised by Live.test.ts, pause `guides/frame-loop.ts` and switch to `guides/in-order.ts` with reduced motion off. The new demo starts with `data-held` still set and displays Play, even though the pause action was for the previous demo and the new file should start playing when visible.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: pause state is shared across file changes
- confidence: sure

## Source drops relative imports written as a bare dot or dot-dot
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: A blending explainer importing a sibling export via `from './'` reaches `blending/index.ts`, but the equivalent directory specifier `from '.'` never enters the dependency walk. Source silently omits the barrel and any files reached only through it. The same discrepancy applies to `'..'` versus `'../'` for a parent directory.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: relative import detection requires a slash
- confidence: sure

## Files read
site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 4 findings, files read: 7 -->
