## A draft that returns to its starting value can leave Undo enabled
- where: apps/playground/src/app/edits.ts:34 (set)
- scenario: Use the numeric history exercised by apps/playground/test/edits.test.ts. Start at 1 with no recorded history, draft 2, draft 1, then settle → the subscriber last sees canUndo() true after the second draft. Settling clears held, but both equality checks bypass notification, so the subscriber never sees Undo become unavailable.
- evidence: read
- severity: low
- fix:
- size: line
- cause: draft state changes without a history notification
- confidence: sure

## An unrelated pointer release ends a held spinner's undo step
- where: apps/playground/src/app/drafting.ts:97 (settleOnEnd)
- scenario: Hold a weight spinner's ArrowUp key so it repeats while using a pointer to interact with a non-focusable part of the playground → pointerup settles the keyboard burst even though ArrowUp remains down. Continued repeats start another draft, so undo takes more than one step for one held key.
- evidence: read
- severity: low
- fix:
- size: function
- cause: end listeners ignore the active gesture kind
- confidence: sure

## A pending spinner timeout can record another control's unfinished draft
- where: apps/playground/src/app/drafting.ts:92 (settleOnEnd)
- scenario: Change a custom numeric field with the wheel, then start drafting in a ControlPanel control before the wheel's quiet timeout, with no intervening focusout, click or pointerup → the wheel timer calls settle on the shared composition and records the new control's intermediate value. Finishing the new edit creates another undo step and Undo can stop at the intermediate value.
- evidence: read
- severity: low
- fix: apps/playground/src/app/edits.ts
- size: design
- cause: pending settlement owns no draft identity
- confidence: likely

## Sent maps and sets display as empty objects
- where: apps/playground/src/app/EventsPanel.tsx:87 (eventText)
- scenario: Edit the marks-and-hits preset's step patch to send new Map([['pass', set.pass]]) through the supported set.send(event) API → each sent row displays {} regardless of the pass. The formatter should expose the payload or explicitly identify that representation as unsupported.
- evidence: read
- severity: low
- fix:
- size: function
- cause: JSON serialization drops collection entries
- confidence: sure

## Project-back slider offers a distance the readout cannot use
- where: apps/playground/src/app/ReadBack.tsx:66 (ReadBack)
- scenario: Pause or seek to score time 0, pick a subject and move Project Back to its upper endpoint → the control offers one frame back and stores it, but back stays at zero so the read remains at 0 and the thumb returns to the start. The available range should reflect how far the panel can actually project.
- evidence: read
- severity: low
- fix:
- size: line
- cause: slider maximum exceeds the usable range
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
