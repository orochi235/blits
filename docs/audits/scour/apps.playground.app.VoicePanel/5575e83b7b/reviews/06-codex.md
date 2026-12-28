## Hit and mark editors block the final millisecond of a pass
- where: apps/playground/src/app/MarksFields.tsx:41 (atIn)
- scenario: Set a patch period to 100 ms and enter a hit or mark at 99.5 ms. The editor clamps it to 99 ms even though inPass accepts every finite time below 100 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/MarksFields.tsx
- size: function
- cause: integer offset used for an exclusive fractional bound
- confidence: sure

## Switching away from a voice forgets the pass count Repeat promises to restore
- where: apps/playground/src/app/VoicePanel.tsx:257 (VoicePanel)
- scenario: Set a voice to three passes, turn Repeat on, select another voice, return, and turn Repeat off. VoiceColumn unmounts the keyed panel on selection change, so written restores one pass from the empty cache instead of three.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: remembered count belongs to the mounted editor
- confidence: sure

## Playground playback stops on blur without settling its mixes
- where: apps/playground/src/app/usePlayback.ts:53 (usePlayback)
- scenario: Switch windows during playback. Blur cancels the next frame immediately, leaving the last pose on screen at its active gains. CLAUDE.md requires demos to settle by ramping mix gains down over 400 ms and back up on focus.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: focus handlers only control the frame request
- confidence: sure

## Editing one mark can rename or remove other valid imported marks
- where: apps/playground/src/app/MarksFields.tsx:124 (marksOf)
- scenario: Open a composition with marks "start " at 50 ms and "beat" at 80 ms. The loader and cue validator accept "start " as a distinct name. Change only the time of "beat" and click Done. The editor trims every name, treats "start " as the reserved name "start", and drops the unrelated mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/MarksFields.tsx
- size: function
- cause: commit normalizes untouched mark keys
- confidence: sure

## The voice panel hides the hit or mark error that prevents a blend from cueing
- where: apps/playground/src/app/VoicePanel.tsx:55 (SCHEMA)
- scenario: Blend two 1000 ms voices, give one a hit at 800 ms, then shorten that member's patch to 500 ms. cueGroups reports a hits error on the member and refuses to cue the blend. The panel for that member shows the hit in its regular summary with no error. The reason only appears once the user opens the hits dialog.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/MarksFields.tsx
- size: function
- cause: structured hits and marks errors have no panel row mapping
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/usePlayback.ts
<!-- done: 5 findings, files read: 6 -->
