## Event rows erase Map and Set contents
- where: apps/playground/src/app/EventsPanel.tsx:82 (eventText)
- scenario: A code patch sends a Map containing an instrument name and velocity, or a Set of active notes. The event cell shows "{}" for each, exactly as it does for an empty record, so the inspector hides the payload it received.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: function
- cause: JSON serialization ignores collection entries
- confidence: sure

## The pulse weight preset computes animation from frame time
- where: apps/playground/src/app/WeightField.tsx:12 (PRESETS)
- scenario: Insert "pulse" as a weight signal. Every weight evaluation computes a sine from the current mix timestamp and subject index, bypassing the voices, weights and loop controls that CLAUDE.md requires demos to use for motion.
- evidence: read
- severity: low
- fix: apps/playground/src/app/WeightField.tsx
- size: design
- cause: oscillation implemented in a time-driven weight callback
- confidence: sure

## Canceling a voice rate edit leaves a phantom undo step
- where: apps/playground/src/app/drafting.ts:16 (useDraft)
- scenario: Start with an empty undo history, type 2 into a voice's rate field at 1×, then press Escape before it commits. ControlPanel restores 1 through draftConfig, which creates a new composition equivalent to the original. The held baseline survives because the restore is routed as another draft. Undo is now enabled despite the cancellation. If there were a prior edit, the first Undo would consume this invisible draft instead of undoing that edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/drafting.ts, apps/playground/src/app/edits.ts
- size: design
- cause: draft restoration has no cancellation path to clear its undo baseline
- confidence: sure

## Canceling the project-back slider keeps the dragged lookback
- where: apps/playground/src/app/ReadBack.tsx:70 (ReadBack)
- scenario: Pause after one second, drag project back from 500 ms to 200 ms, and cancel the drag with Escape. onInput has already saved 200 ms as the controlled setting. The slider reports cancellation without an onChange value, so the readback stays at 200 ms instead of restoring 500 ms.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: live slider values overwrite the committed lookback
- confidence: sure

## Live announcement changes the name an anchor is waiting for
- where: apps/playground/src/app/EventsPanel.tsx:231 (EventsPanel)
- scenario: Set a top-level voice's start anchor to {"with":"beat "} and type the same name with its trailing space into the live announce field. The live action sends "beat", so the voice stays pending. An authored announcement with the same entered name preserves the space and resolves that anchor.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: line
- cause: only live announcement trims exact mark names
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

<!-- done: 5 findings, files read: 9 -->
