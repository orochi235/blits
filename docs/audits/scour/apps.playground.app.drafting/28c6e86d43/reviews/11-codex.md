## Canceling a project-back drag leaves the projected time changed
- where: apps/playground/src/app/ReadBack.tsx:70 (ReadBack)
- scenario: With the score past 500 ms, drag the project-back thumb from 500 ms to 200 ms, then press Escape during the drag or let the browser cancel the pointer. The slider reports cancellation without a replacement value, but each input has already overwritten the saved offset, so the table stays at 200 ms back instead of returning to 500 ms back.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview and committed offsets share one state
- confidence: sure

## Scrolling elsewhere splits a held spinner edit into multiple undo steps
- where: apps/playground/src/app/drafting.ts:55 (wheel listener)
- scenario: Hold ArrowUp on a weight number field and scroll over the surrounding panel while key repeats are still changing the weight. The window's wheel listener replaces the active key gesture even though the wheel never edited the field. The next ArrowUp repeat settles the first part of the hold and starts another undo step. One Undo should restore the weight from before the hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unrelated wheel input replaces the gesture owning the draft
- confidence: sure

## Releasing a second pointer settles a spinner held by the first pointer
- where: apps/playground/src/app/drafting.ts:97 (settleOnEnd)
- scenario: On a multitouch device, hold a weight spinner with one finger while a second finger touches and releases elsewhere in the panel. The second finger's pointerup settles the first finger's draft even though its spinner is still repeating, so one Undo after both fingers are released rolls back only the last part of the weight change. The spinner's undo step should extend until its own initiating pointer is released.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer gestures and their release listeners ignore pointer identity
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
