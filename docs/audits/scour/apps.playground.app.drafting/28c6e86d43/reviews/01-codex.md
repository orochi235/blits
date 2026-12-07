## Opening a file can absorb the draft that was visible before it
- where: apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)
- scenario: A number control has a draft on screen when a file read completes → the raw composition setter consumes the draft's original undo baseline, so undoing the file open skips the composition that was visible just before it opened. Shared-link opens settle that draft first.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/useComposition.ts
- size: function
- cause: file open uses the ordinary composition setter
- confidence: sure

## File read failures never reach the refusal message
- where: apps/playground/src/app/FileButtons.tsx:28 (open)
- scenario: Select a JSON file that becomes unreadable before the browser finishes reading it → File.text() rejects and the discarded promise triggers an unhandled rejection. The file's name should appear in the open failure status.
- evidence: read
- severity: low
- size: function
- cause: uncaught file read rejection
- confidence: sure

## A slower first file open can overwrite a later selection
- where: apps/playground/src/app/FileButtons.tsx:28 (open)
- scenario: Select a large valid file, then a small valid file before the first read finishes → if the small read resolves first, the older read can overwrite the latest selection when it completes.
- evidence: read
- severity: low
- size: function
- cause: overlapping reads apply in completion order
- confidence: sure

## Opening a link can be overwritten by a bounds field that disappears
- where: apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)
- scenario: Type a valid new offset bound without committing it, then let a shared hash open a composition with unbounded offset → the old bounds input unmounts and UnitField commits its pending text during cleanup. Its callback writes a whole composition built from the previous render, replacing the imported composition. Opening the link should leave the imported composition on screen.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useComposition.ts
- size: design
- cause: numeric teardown writes a captured composition
- confidence: likely

## Removing a fit cap input can restore the previous pipeline
- where: apps/playground/src/app/FitSteps.tsx:99 (FitRow)
- scenario: Type an uncommitted cap, then open a shared hash with the same span ID and a fit that omits overrun → the disappearing UnitField commits on unmount, and put builds from the old step list. The old group write can bring back the overrun and replace the imported fit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/useComposition.ts
- size: design
- cause: unmount commit uses a stale step list
- confidence: likely

## Replacing a numeric weight with a signal can be undone by field teardown
- where: apps/playground/src/app/WeightField.tsx:58 (WeightRow)
- scenario: Leave a number typed in a voice's weight field and open a shared hash with the same voice ID and a signal weight before the text commits → switching forms removes UnitField, whose cleanup can send the old numeric edit through the old voice writer and replace the loaded signal. The composition that opened should retain its signal.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx, apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/useComposition.ts
- size: design
- cause: unmount commit carries the previous weight form and spec
- confidence: likely

## The end of a looping keys timeline seeks to its first key
- where: apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)
- scenario: Give a forward-playing keys patch a 1000 ms period, a loop, and different first and last keys, then scrub to 1000 ms → passing the patch position straight to the voice clock lands on elapsed 1000, phase 0 of the next pass, so the playhead and sampled value jump to the first key instead of showing the last key.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: patch position used as absolute voice elapsed time
- confidence: sure

## A wheel step and subsequent key press share an undo burst
- where: apps/playground/src/app/drafting.ts:52 (settleOnEnd)
- scenario: Wheel a focused numeric weight up one notch, then tap ArrowUp twice within one second without moving focus → the wheel-created burst has no start key, so neither key release closes it and one undo removes all three increments. Each key release should finish its own burst.
- evidence: read
- severity: medium
- size: function
- cause: pending burst retains the first input's end condition
- confidence: sure

## Clearing the history leaves a draft undoable
- where: apps/playground/src/app/edits.ts:82 (createEdits)
- scenario: A caller drafts a new value and then clears the history to start afresh → canUndo still returns true and Undo restores the pre-clear value, because clear only empties the history stacks. The old draft baseline should cease to be undoable when history is cleared.
- evidence: read
- severity: low
- size: function
- cause: clear ignores the pending draft baseline
- confidence: sure

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
apps/playground/src/app/edits.ts
apps/playground/src/app/useComposition.ts

<!-- done: 9 findings, files read: 8 -->
