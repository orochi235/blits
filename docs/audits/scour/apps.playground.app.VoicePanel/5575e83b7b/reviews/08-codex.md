## Switching voices loses the pass count saved by Repeat
- where: apps/playground/src/app/VoicePanel.tsx:257 (VoicePanel)
- scenario: Set a voice to three passes, turn Repeat on, select another voice, then return and turn Repeat off. VoiceColumn remounts the keyed panel, so the saved three passes disappear and Repeat off writes one.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: pass count stored in a selection-scoped component
- confidence: sure

## The mark and hit editors exclude the final fractional millisecond
- where: apps/playground/src/app/MarksFields.tsx:41 (atIn)
- scenario: Enter a hit or mark at 999.5 ms in a 1000 ms pass. The editor clamps it to 999 ms even though the same helper validates every time strictly below 1000 ms as in bounds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subtracting an integer from an exclusive continuous bound
- confidence: sure

## Blurring the playground freezes it without settling its mixes
- where: apps/playground/src/app/usePlayback.ts:48 (usePlayback)
- scenario: Switch windows while a preset is animating. The blur handler cancels the next frame immediately and leaves the stage at its current animated pose. CLAUDE.md requires the demo to keep syncing through a 400 ms gain fade to rest and fade back up on focus.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: immediate frame cancellation on blur
- confidence: sure

## The kind menu offers a span conversion that silently fails for groups holding blends
- where: apps/playground/src/app/GroupPanel.tsx:50 (KindRow)
- scenario: With the blend preset, add an owner and move the tone blend into it. The kind menu offers span because the members have finite patches and the group runs forward. Selecting it leaves the group an owner with no explanation. The conversion creates default queue order, and setGroup refuses it because the blend requires together order. The owner schema exposes no order setting to resolve the refusal.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: kind menu checks individual children but misses the blend order requirement
- confidence: sure

## The current-pose toggle offers a shared blend edit based on one patch
- where: apps/playground/src/app/VoicePanel.tsx:121 (SCHEMA)
- scenario: In the blend preset, change one tone member to a wave, select a remaining keys member, and enable from current. The toggle is enabled for the keys member, but withVoice rejects the shared edit because the wave cannot use current-pose capture. The control stays off without explaining the refusal.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: local patch eligibility used for a shared option
- confidence: sure

## Normal Pause leaves the transport rate running
- where: apps/playground/src/app/usePlayback.ts:25 (usePlayback)
- scenario: Click Pause during forward playback and inspect the playground transport in the debug panel. Its rate still reads the forward rate because Pause cancels frame sync and Play rebases the clock. CLAUDE.md requires ordinary playback pause to go through the mix rate, with suspended sync reserved for scrubbing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pause and scrub share the frame-stop gate
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/usePlayback.ts
<!-- done: 6 findings, files read: 6 -->
