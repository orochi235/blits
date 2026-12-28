## The glide editor leaves out the stiffness option
- where: apps/playground/src/app/PatchPanel.tsx:37 (OPTIONS)
- scenario: Choose a glide, set its bounds, and try to tune the spring that returns it from outside those bounds. The compiler supports glide stiffness, but the panel has no field to read or change it, including when a loaded composition already specifies it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete glide option list
- confidence: sure

## Reverse scrubbing to an interior pass's last key samples the next pass's first key
- where: apps/playground/src/app/PatchPanel.tsx:97 (elapsedForPhase)
- scenario: On a two-pass keys patch going backward, scrub to 1000 ms while the voice is at elapsed 300 ms in its first 1000 ms pass. The seek lands at exactly 1000 ms. The panel labels it as the first pass's end, but the engine's keyed read uses the second pass's phase 0, so a 0-to-90 turn shows 0 instead of 90.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scrub and playback disagree on pass boundary ownership
- confidence: sure

## The ruler stays interactive after its voice can no longer accept a seek
- where: apps/playground/src/app/PatchPanel.tsx:347 (PatchPanel)
- scenario: Let a non-looping voice finish and leave, then drag its keys ruler. A handle remains in the compiled handles map and the panel still supplies a seek callback, but the retired handle's seek is a no-op. The playhead stays at the end even though the ruler presents itself as enabled.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: seek availability follows handle presence instead of cue reachability
- confidence: sure

## Scrubbing to the end of a forward one-shot cannot preview its held channel's last key
- where: apps/playground/src/app/PatchPanel.tsx:97 (elapsedForPhase)
- scenario: Use a 1000 ms one-shot with freeze after and a 1000 ms wait on a scale lane whose endpoints are 1 and 2. With the mix held mid-pass, scrub to the timeline's right edge. The seek always lands just below 1000 ms, where the engine still holds scale at 1. The exact final sample is reachable for this frozen one-shot and would show 2.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: moving every forward endpoint inward even when it has no following pass
- confidence: sure

## Editing a selected key's curve also changes other lanes at a shared stop
- where: apps/playground/src/app/PatchPanel.tsx:366 (PatchPanel)
- scenario: Load a keys patch with scale and turn authored together at the final stop. Select the scale key and pick a stepped curve for its curve-in field. Turn becomes stepped too because the editor writes the source stop's single ease. The UI presents the control as part of the selected key editor and gives no indication that the edit changes the other lane.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: lane editor writes a stop-wide easing field
- confidence: sure

## The playhead points to the last key while a pending reverse voice displays its first key
- where: apps/playground/src/app/PatchPanel.tsx:241 (PatchPanel)
- scenario: Open the backward preset and select its backward voice before 500 ms. Its negative rate anchors elapsed at the end of two passes, so the playhead points to the last key. With freeze before and no pending seek, the engine displays phase 0 while waiting, including the first key's blue color instead of the orange end color.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: raw elapsed used for a frozen read
- confidence: sure

## A fresh keys patch can start with a key selected from the discarded patch
- where: apps/playground/src/app/PatchPanel.tsx:258 (PatchPanel)
- scenario: Select the last scale key in a keys patch, switch to wave, then switch back to keys. The new blank patch has a scale key at the same index, so the controlled timeline presents it as selected even though the user never selected a key in the new patch.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selection survives patch-kind replacement
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 7 findings, files read: 7 -->
