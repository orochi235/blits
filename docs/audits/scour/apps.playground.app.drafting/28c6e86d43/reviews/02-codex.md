## A failed file read leaves Open without error feedback
- where: apps/playground/src/app/FileButtons.tsx:27 (FileButtons.open)
- scenario: Choose a file on a removable or synced drive that becomes unreadable after selection → the read rejects, the open action produces an unhandled rejection, and the file status stays unchanged. The failed open should report the selected file.
- evidence: read
- severity: low
- size: line
- cause: unhandled file read rejection
- confidence: sure

## A slow file read can undo a more recent Open choice
- where: apps/playground/src/app/FileButtons.tsx:27 (FileButtons.open)
- scenario: Pick a slow-to-read file A, then use Open to pick a file B that loads first → B opens, then A replaces it when its read finally completes. The latest file selection should determine the composition.
- evidence: read
- severity: low
- size: function
- cause: unordered asynchronous opens
- confidence: sure

## File Open folds a pending edit into the import's undo step
- where: apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)
- scenario: Open a slow-to-read file and wheel-step a numeric field while the read is pending. If the read completes during the spinner's undo-settlement interval → App's edits.set records the pre-draft composition as the import's undo target. Undo should recover the composition visible just before the import, as it does when opening a shared link during a draft.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/useComposition.ts
- size: function
- cause: file imports bypass draft settlement
- confidence: sure

## Resetting an already-default fold rule consumes an undo step
- where: apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)
- scenario: Change a voice and then click the reset button beside an untouched default fold rule → the panel writes a new composition with identical contents and Undo initially does nothing visible. A reset with no change should leave the previous edit at the top of Undo.
- evidence: read
- severity: low
- size: line
- cause: reset submits a fresh object for a no-op
- confidence: sure

## Switching a constant weight to signal and back changes its value
- where: apps/playground/src/app/WeightField.tsx:45 (WeightRow)
- scenario: Start at weight 0.25 and switch to signal, which generates `() => 0.25`. Switch back to number without editing the signal → the weight becomes 1 and changes the mix. The equivalent constant signal can round-trip to 0.25.
- evidence: read
- severity: low
- size: function
- cause: number conversion discards generated constant
- confidence: sure

## An interrupted pointer burst can merge with the next spinner gesture
- where: apps/playground/src/app/drafting.ts:21 (settleOnEnd)
- scenario: On a touch device, step a number and let the browser cancel the pointer gesture when it takes over scrolling. Before the idle timer expires, step the still-focused control again → the second gesture extends the first draft and one Undo rolls back both. Pointer cancellation should close the first gesture.
- evidence: read
- severity: low
- size: line
- cause: missing pointer cancellation boundary
- confidence: sure

## Clearing the history leaves a pending draft undoable
- where: apps/playground/src/app/edits.ts:82 (createEdits)
- scenario: A history consumer calls source.clear() while a number preview is on screen → canUndo remains true because held survives, Undo can restore the pre-clear composition, and a later settle can record the pre-clear edit. Clear should reset the entire undo state.
- evidence: read
- severity: low
- size: function
- cause: clear resets only recorded entries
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

<!-- done: 7 findings, files read: 8 -->
