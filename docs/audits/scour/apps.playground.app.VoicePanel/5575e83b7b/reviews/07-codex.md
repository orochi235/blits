## Blur freezes the playground before it can settle
- where: apps/playground/src/app/usePlayback.ts:53 (usePlayback)
- scenario: Switch windows while a score is visibly in motion → blur cancels the next frame and freezes the current pose. CLAUDE.md requires syncing through a 400 ms gain fade to rest and bringing the gain back on focus.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: blur only cancels the animation frame
- confidence: sure

## Hit and mark editors discard valid times in the last millisecond
- where: apps/playground/src/app/MarksFields.tsx:41 (atIn)
- scenario: Set a hit or mark to 999.5 ms in a 1000 ms pass → the editor caps it at 999 ms even though inPass accepts every finite nonnegative time strictly below 1000.
- evidence: read
- severity: low
- fix: apps/playground/src/app/MarksFields.tsx
- size: function
- cause: exclusive time limit treated as an integer limit
- confidence: sure

## Reselecting a repeating voice loses its previous pass count
- where: apps/playground/src/app/VoicePanel.tsx:257 (VoicePanel)
- scenario: Set passes to 3, enable repeat, select a different voice, then return and turn repeat off → the count falls back to 1. VoiceColumn keys the panel by the selected voice, so switching destroys the map that the passes hint promises to restore from.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: remembered count stored in the keyed panel
- confidence: sure

## The kind menu offers a span conversion that drops the edit for blended children
- where: apps/playground/src/app/GroupPanel.tsx:49 (KindRow)
- scenario: Give an owner two finite keys voices in a blended role and choose span → the menu enables span, but setGroup silently keeps the owner. The conversion creates default span settings, which play children in queue order, while a blend requires together order. The span settings are inaccessible before converting.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: kind menu checks child patches but misses the blend order requirement
- confidence: sure

## A keys blend member offers current-value capture when its blend cannot use it
- where: apps/playground/src/app/VoicePanel.tsx:121 (SCHEMA)
- scenario: Blend a keys voice with a wave voice, select the keys member and enable from current → the switch is enabled, but withVoice refuses the edit because the shared setting requires every member to use keys. Show the blend-wide restriction on the control.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: eligibility checks only the selected patch
- confidence: sure

## Repeat controls imply a finite pass count for an endless motion patch
- where: apps/playground/src/app/VoicePanel.tsx:67 (SCHEMA)
- scenario: Change a voice to a spring, turn repeat off and set passes to 1 → the panel accepts and saves a finite pass count, but the spring has no fixed pass and the voice remains endless. The controls should reflect that the patch has no pass to repeat.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: repeat eligibility checks span placement without checking for a fixed pass
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/usePlayback.ts
<!-- done: 6 findings, files read: 6 -->
