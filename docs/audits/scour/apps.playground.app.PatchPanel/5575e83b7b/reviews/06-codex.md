## The timeline offers scrubbing after the voice can no longer seek
- where: apps/playground/src/app/PatchPanel.tsx:315 (PatchPanel)
- scenario: Play a finite one-shot until its handle is done, then drag its patch timeline ruler. VoiceColumn still supplies onSeek because the handle still exists. The timeline accepts the gesture, but the handle has no cued voice and seek returns without moving anything. The timeline should disable scrubbing when this happens.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: handle existence is used as a proxy for seek availability
- confidence: sure

## Scrubbing a backward loop to its right edge renders the next pass's first key
- where: apps/playground/src/app/PatchPanel.tsx:96 (elapsedForPhase)
- scenario: Use a backward keys voice from the backward preset during its first 1000 ms pass and scrub to that pass's right edge. The seek writes exactly 1000 ms. The patch timeline passes the reverse-edge flag and displays the right edge, while the engine samples phase 0 at the same internal boundary. The seek should land on the current pass's last-key side of the boundary.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: the editor and sampler assign reverse pass boundaries to different passes
- confidence: sure

## A pending backward voice's playhead points to the last key while the stage holds the first
- where: apps/playground/src/app/PatchPanel.tsx:240 (PatchPanel)
- scenario: Open the backward preset and select its backward voice before its 500 ms start. Its freeze-both setting makes the engine sample the first frame until the voice starts. The editor computes phase from the handle's raw starting elapsed of 2000 ms and shows the last key. The playhead should show the held frame until the voice starts or a pending seek changes the held frame.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx, apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: the playhead uses the raw clock without the pending hold
- confidence: sure

## The selected key survives replacing the entire patch
- where: apps/playground/src/app/PatchPanel.tsx:258 (PatchPanel)
- scenario: Select the second scale key of a keys patch, switch its kind to wave, then switch back to keys. The replacement's unrelated second scale key becomes selected because the old channel and index are still stored. A blank replacement should open with no selected key.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: line
- cause: key selection is not cleared when the patch is replaced
- confidence: sure

## A channel's curve editor silently changes other channels on the same stop
- where: apps/playground/src/app/PatchPanel.tsx:366 (PatchPanel)
- scenario: In the stagger-wave preset, select the scale key at the shared middle stop and change “curve in” or toggle “same as patch.” The code writes the shared stop's ease, so the offset curve also changes. The channel key editor should communicate the shared edit and its scope or apply the edit only to the selected channel.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/app/KeyEditor.tsx
- size: function
- cause: channel-specific controls edit a stop-wide property
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 5 findings, files read: 7 -->
