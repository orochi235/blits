## Opening a file can swallow an in-progress edit
- where: apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)
- scenario: Open a local file while a draft is still active when the file read completes → the file replaces the draft and undo restores the pre-draft composition. Opening a shared link in the same state records the draft first so undo restores the composition that was showing.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: local file open bypasses openAsEdit
- confidence: sure

## An older file selection can replace a newer one
- where: apps/playground/src/app/FileButtons.tsx:25 (FileButtons)
- scenario: Select a slow-to-read file and then a second valid file whose read completes first → the second composition opens, then the first unexpectedly replaces it when its read completes. An older invalid selection can similarly leave a refusal after the newer file opens.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unordered asynchronous open completions
- confidence: sure

## A file read failure leaves the user without feedback
- where: apps/playground/src/app/FileButtons.tsx:27 (FileButtons)
- scenario: Select a file that becomes unreadable before its bytes are loaded, such as a file on a drive that disconnects → file.text() rejects, the change handler discards the promise, and the UI shows no refusal for the selected file.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unhandled file read rejection
- confidence: sure

## A second key's spinner burst can remain pending after release
- where: apps/playground/src/app/drafting.ts:59 (settleOnEnd)
- scenario: Hold ArrowUp in a number field, press ArrowDown so it steps, then release ArrowDown first → the last stepping key's release leaves the edit as a draft until ArrowUp is released or the timer expires.
- evidence: read
- severity: low
- fix:
- size: function
- cause: burst tracks only the first key
- confidence: sure

## A canceled pointer hold leaves the edit pending
- where: apps/playground/src/app/drafting.ts:21 (settleOnEnd)
- scenario: Hold a numeric stepper on a touch device and have the browser cancel the pointer when it takes over the gesture → the stepper stops on pointercancel, but the composition keeps the already visible change as a draft for up to another second. Undo during that interval drops the edit without creating a Redo step.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing pointer cancellation settlement
- confidence: sure

## Clearing history leaves an undoable draft
- where: apps/playground/src/app/edits.ts:82 (createEdits)
- scenario: Start a draft, then have the history consumer clear the stack → canUndo still returns true and Undo restores the composition from before the clear. If the burst timer settles first, it records an entry spanning the clear.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clear ignores the held snapshot
- confidence: sure

## Removing an overrun step can bring it back with its old cap edit
- where: apps/playground/src/app/FitSteps.tsx:99 (FitRow)
- scenario: Type a cap without committing it, then remove the step while the input is still focused, such as by undoing the addition through the history source. UnitField commits pending typing when unmounted, and this callback writes the old step list with the typed cap, reinstating the step instead of leaving the restored list in place.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unmount commit writes a captured step list
- confidence: likely

## The number field cannot author weights that change the shape of a fade
- where: apps/playground/src/app/WeightField.tsx:55 (WeightRow)
- scenario: Set a fading voice's steady weight to 2 in a composition file and open it, or use a constant signal returning 2. At half fade the voice contributes at full weight because blits clamps after multiplying. Entering 2 in the number form caps it at 1, leaving only half weight at the same point.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: editor clamps the raw weight before blits applies fades
- confidence: sure

## A numeric rule with extra file metadata can lose its bounds editors
- where: apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)
- scenario: Load a valid offset rule such as {"rule":"sum","bounds":[-2,2],"type":"numeric"} → the kit applies the bounds and the row shows the bounds toggle on, but the lower and upper inputs never appear. The loader accepts extra keys, and the channel name already identifies which rules are numeric.
- evidence: read
- severity: low
- fix:
- size: line
- cause: metadata property used as a channel discriminator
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
