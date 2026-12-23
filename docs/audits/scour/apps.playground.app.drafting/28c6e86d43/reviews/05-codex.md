## A slow keyboard repeat splits one held spinner press into multiple undo steps
- where: apps/playground/src/app/drafting.ts:82 (settleOnEnd)
- scenario: Hold ArrowUp in the weight number field with the system keyboard repeat delay configured above one second. The first increment settles after one second while ArrowUp is still down. The repeats then start a new undo entry, so one Undo cannot reverse the whole press.
- evidence: read
- severity: low
- size: function
- cause: the inactivity timer runs during a tracked key press
- confidence: sure

## Releasing a second pointer settles a spinner that is still held
- where: apps/playground/src/app/drafting.ts:97 (settleOnEnd)
- scenario: On a touchscreen, hold a finger on a weight spinner and tap an inert area with a second finger while the spinner is repeating. The second finger's pointerup settles the draft while the first finger is still down. Subsequent repeats create a second undo entry for the same spinner press.
- evidence: read
- severity: low
- size: function
- cause: pointer gestures and end listeners do not track pointer IDs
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

<!-- done: 2 findings, files read: 9 -->
