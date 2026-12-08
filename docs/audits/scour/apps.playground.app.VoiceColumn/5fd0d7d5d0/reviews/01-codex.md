## An earlier file open can replace a newer one after switching tabs
- where: apps/playground/src/app/FileButtons.tsx:37 (FileButtons)
- scenario: Select a composition on a slow drive, switch to Plots and back to Voice, then select a small local composition. The Voice tab remounts its contents, so both reads pass the latest-request check in their own instances. When the first read finishes last, it replaces the newer composition. The earlier read should be superseded by the newer selection.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: request counter scoped to a mount without invalidation on unmount
- confidence: sure

## A refused bound becomes the starting value for a relative edit
- where: apps/playground/src/app/RulesPanel.tsx:177 (RulesPanel, boundsRow)
- scenario: With opacity bounds [0, 1], type 2 into the lower bound and pause. The idle commit is refused, so the composition still holds 0, but UnitField keeps 2 in the draft and records it as the committed baseline. Replace the text with `-=1.5` and press Enter. The editor writes 0.5 using the refused 2, even though the held lower bound was 0 and subtracting 1.5 from it should write -1.5.
- evidence: read
- severity: low
- fix:
- size: line
- cause: idle commits advance the input baseline before the crossing check
- confidence: sure

## The patch playhead offers scrubbing when the selected voice has no handle
- where: apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)
- scenario: Rename a keys voice to match an earlier voice in the cue order, so compilation skips the duplicate. Its keys remain editable, but the patch timeline still offers playhead scrubbing. Scrubbing calls Player.live, which returns immediately for the missing handle, so the playhead stays at zero. The seek interaction should be unavailable while the voice has no clock.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: seek wired independently of handle availability
- confidence: sure

## Files read
apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 3 findings, files read: 3 -->
