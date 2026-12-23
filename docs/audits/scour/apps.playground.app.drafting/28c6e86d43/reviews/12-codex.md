## The booker tag field does not match tags made by pasting their padded text
- where: apps/playground/src/app/EventsPanel.tsx:184 (EventsPanel)
- scenario: Author the tag `sound` in the tags field, then paste `sound ` into the booker filter. The composition's tag editor trims its input, but this field passes the trailing space into the exact-match subscription, so both booked and sent rows disappear. Preserve exact matching for imported tags with significant spaces while making it possible to select the authored tag unambiguously.
- evidence: read
- severity: low
- size: function
- cause: inconsistent tag entry normalization
- confidence: sure

## A narrow marks list can omit the next mark entirely
- where: apps/playground/src/app/EventsPanel.tsx:68 (marksNear)
- scenario: Call the exported helper with marks at 0 and 200, now 100, and a one-row budget. The future allocation is zero and the result contains only the old mark, though the helper promises to show the next mark. With one slot it needs a defined priority that can surface the upcoming item.
- evidence: read
- severity: low
- size: line
- cause: future allocation rounds down to zero
- confidence: sure

## Project-back offers slider positions that cannot be selected
- where: apps/playground/src/app/ReadBack.tsx:66 (ReadBack)
- scenario: Open read back at time zero or pause in the first frame. The slider offers a full frame of lookback, but the displayed value immediately clamps to the time elapsed. At zero it snaps back to zero, and the stored request can then take effect as playback advances. The slider's available range should reflect the amount of lookback it can show.
- evidence: read
- severity: low
- size: line
- cause: slider maximum and effective value use different bounds
- confidence: sure

## The event table erases the contents of map and set payloads
- where: apps/playground/src/app/EventsPanel.tsx:82 (eventText)
- scenario: In the marks-and-hits preset's motion step, change the documented `set.send({ pass: set.pass })` call to `set.send(new Map([['pass', set.pass]]))`. Different passes display as the same `{}` in the sent table because JSON serialization skips the entries. A set of values loses its contents the same way.
- evidence: read
- severity: low
- size: function
- cause: JSON serialization ignores collection entries
- confidence: sure

## An unrelated pointer release splits a keyboard spinner's undo step
- where: apps/playground/src/app/drafting.ts:95 (settleOnEnd)
- scenario: Hold ArrowUp on a numeric weight or fit cap. While it repeats, press and release the mouse over an unfocusable part of the window without moving focus. The global pointerup listener settles the keyboard edit even though the key is still held. Subsequent repeats start another draft, so undo steps through pieces of one key hold.
- evidence: read
- severity: low
- size: function
- cause: end listeners do not match the initiating gesture
- confidence: sure

## Reverting a draft to its original value can leave Undo shown as available
- where: apps/playground/src/app/edits.ts:34 (createEdits)
- scenario: In an empty history, draft a different value and then draft the original value again before settling. This is possible with a draft control that selects between existing values. Both draft emissions tell the lab that Undo is available because the baseline is still held. Settle clears the baseline, sees that the displayed value is already the original, and emits nothing. Undo is no longer available, but subscribers receive no update.
- evidence: read
- severity: low
- size: line
- cause: clearing a draft baseline can skip subscriber notification
- confidence: sure

## Undo and redo can carry score folds into a different composition
- where: apps/playground/src/app/useComposition.ts:64 (useComposition)
- scenario: Open a file containing group id `g` over a composition that also has a group with id `g`. Fold the new group and undo the open. The old composition comes back with its unrelated group folded because the open counter only advances on the initial open and `useScore` prunes folds by id. Redo can carry a fold across the same boundary in the other direction.
- evidence: read
- severity: low
- fix: apps/playground/src/app/edits.ts, apps/playground/src/app/useScore.ts
- size: design
- cause: composition identity changes only on the initial open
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
<!-- done: 7 findings, files read: 9 -->
