## Returning the book-ahead field to its starting value can discard redo
- where: apps/playground/src/app/edits.ts:33 (createEdits.set)
- scenario: Change book ahead from 100 to 110 ms, undo, then wheel one step up and one step down in the focused field before the burst settles. withAhead creates a new composition when it removes the 110 ms override, so settlement records an edit from the default to the same default. Undo spends a step without changing the booker and the earlier redo is lost.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useComposition.ts
- size: design
- cause: reference equality for a composition restored through immutable edits
- confidence: sure

## Window focus loss can join two separate spinner gestures into one undo step
- where: apps/playground/src/app/drafting.ts:31 (keydown gesture tracking)
- scenario: Focus a weight field and step it with ArrowUp, switch away from the browser while holding the key, release it in the other app and switch back before the one-second fallback. When the browser delivers window blur without an input focusout, the key stays in the map. Pressing ArrowUp again reuses the same gesture object and its pending draft, so one undo reverses both gestures. Window blur should end the original gesture when its keyup is lost.
- evidence: read
- severity: low
- size: function
- cause: window blur does not retire held gestures
- confidence: likely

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
