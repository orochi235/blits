## A failed file-open notice survives a successful preset or link open
- where: apps/playground/src/app/FileButtons.tsx:32 (FileButtons)
- scenario: Open a malformed JSON file, then choose a preset or open a valid shared link in the same playground. The composition opens but the file error remains announced and visible indefinitely. A newer open should supersede the old notice.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoiceColumn.tsx, apps/playground/src/app/App.tsx
- size: function
- cause: refusal state clears only on successful file read
- confidence: sure

## Opening a composition can carry a key selection into a different patch
- where: apps/playground/src/app/VoiceColumn.tsx:143 (VoiceColumn)
- scenario: Save a composition with a keys voice, edit that voice's keys, and select a key with a different value at the same channel and index. Open the saved file while still in the Voice tab. The voice ID is unchanged, so React preserves PatchPanel's channel/index selection and the key editor now targets a key from the reopened composition without the user choosing it. A composition opening should reset the key selection.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx
- size: line
- cause: patch panel identity omits the composition opening
- confidence: sure

## A file read failure disappears if the user switches tabs during the read
- where: apps/playground/src/app/FileButtons.tsx:32 (FileButtons)
- scenario: Choose a slow-to-read malformed JSON file, then switch from Voice to Plots before the read resolves. FileButtons unmounts with the Voice tab and the read writes the refusal to the unmounted instance. Returning to Voice shows no error even though this was the latest open request. The latest request's result should still be reported.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: request status belongs to an unmounted tab
- confidence: likely

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/Header.tsx
apps/playground/src/app/Rows.module.css
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 3 findings, files read: 5 -->
