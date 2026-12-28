## Switching voices forgets the pass count that Repeat is supposed to restore
- where: apps/playground/src/app/VoicePanel.tsx:257 (VoicePanel)
- scenario: Set voice A to three passes, turn Repeat on, select voice B, then select A and turn Repeat off. VoiceColumn keys the panel by the selected voice, so A's panel mounts with a fresh map and restores one pass instead of three.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: pass memory scoped to the selected panel mount
- confidence: sure

## Marks and hits clamp valid times in the final millisecond of a pass
- where: apps/playground/src/app/MarksFields.tsx:41 (atIn)
- scenario: Enter 99.5 ms for a hit or mark in a 100 ms pass. The same helper's validation accepts it because 99.5 is below 100, but the editor writes 99 ms. A fractional 100.5 ms pass also clamps an integer entry of 100 ms to 99.5 ms.
- evidence: read
- severity: medium
- size: function
- cause: subtracting one from an exclusive continuous bound
- confidence: sure

## Play and Pause bypass the transport rate
- where: apps/playground/src/app/usePlayback.ts:24 (usePlayback)
- scenario: Play at rate 1 and press Pause without scrubbing. The hook stops requesting frames but leaves the transport rate at 1, so the debug panel still sees a running clock. CLAUDE.md requires normal demo playback to pause through the mix or transport rate and reserves suspending sync for scrubbing.
- evidence: read
- severity: medium
- size: design
- cause: playback state controls frame scheduling instead of transport rate
- confidence: sure

## Losing focus stops playback before the mixes settle
- where: apps/playground/src/app/usePlayback.ts:53 (usePlayback)
- scenario: Switch windows while a voice is visibly moving. Blur cancels the next frame immediately and Focus resumes at full gain. CLAUDE.md requires the demo mixes to settle over 400 ms before stopping and to rise again on focus.
- evidence: read
- severity: medium
- size: design
- cause: focus handlers only schedule and cancel frames
- confidence: sure

## The kind menu offers a span conversion that silently fails for a blend
- where: apps/playground/src/app/GroupPanel.tsx:50 (KindRow)
- scenario: Put two finite key voices from a blended role in a forward owner group and choose Span. The option is enabled because spanFault only checks child kinds and patch lengths. setGroup rejects the conversion because the new span defaults to queue and a span must use together to hold that blend. The group remains an owner with no explanation.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: kind availability omits the blend constraints enforced on write
- confidence: sure

## A loaded span child cannot clear the start that keeps it from cueing
- where: apps/playground/src/app/GroupPanel.tsx:86 (schemaOf)
- scenario: Open a composition with a child span or finite voice whose start is 100 ms under a parent span. The loader accepts it and cueGroups reports that the parent places the child. GroupPanel hides the start row and VoicePanel disables it, so neither can set it to zero in place. The score also locks placement under a span.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: placed children hide or disable correction of a stored start
- confidence: sure

## The current-value switch ignores the patch kinds of other blend members
- where: apps/playground/src/app/VoicePanel.tsx:191 (configOf)
- scenario: Blend two voices in the same role, one with keys and one with a wave, with current-value capture off. The keys voice offers the switch, but enabling it would apply capture to both members and withVoice rejects the write. The switch stays off without showing that every member needs keys.
- evidence: read
- severity: medium
- size: function
- cause: switch availability checks one patch for a shared setting
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/usePlayback.ts

<!-- done: 7 findings, files read: 6 -->
