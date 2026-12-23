## Reloading the drafting module during development leaves its window listeners active
- where: apps/playground/src/app/drafting.ts:28 (module initialization)
- scenario: Run the playground in Vite and edit the drafting module during a hot update that preserves the document. Each evaluation installs a fresh set of capture listeners on the same window. The old listeners keep their gesture and key state alive and still process input on every subsequent event. Each active module instance should own one listener set and release it on disposal.
- evidence: read
- severity: low
- fix:
- size: function
- cause: module listeners have no disposal path
- confidence: likely

## The pulse example computes periodic motion in a frame-sampled callback
- where: apps/playground/src/app/WeightField.tsx:12 (PRESETS)
- scenario: Change a weight to signal and insert pulse. The shipped example calculates its oscillation from the current frame timestamp inside the weight function. CLAUDE.md requires examples to express looping motion through blits voices and loop controls.
- evidence: read
- severity: low
- fix:
- size: design
- cause: example implements its own oscillator
- confidence: sure

## Canceling a project-back slider drag leaves the preview selected
- where: apps/playground/src/app/ReadBack.tsx:70 (ReadBack)
- scenario: After playback reaches two seconds, drag project back from 500 ms to about one second and press Escape while holding the pointer down. The range cancels the drag and suppresses its final commit, but each preview has already overwritten ago. The slider and projected values retain the preview instead of returning to the 500 ms selection.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: previews overwrite committed state without cancellation
- confidence: sure

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
apps/playground/src/app/edits.ts
apps/playground/src/app/ms.ts
apps/playground/src/app/useComposition.ts

<!-- done: 3 findings, files read: 9 -->
