## Reverse scrubbing to a loop boundary shows the last key while blits samples the first
- where: apps/playground/src/app/PatchPanel.tsx:98 (elapsedForPhase)
- scenario: Run a two-pass, 1000 ms keys voice backward with scale going from 1 to 1.5. At elapsed 300 ms, scrub to the right edge. The panel seeks to exactly 1000 ms and draws the playhead at the last key because its phase calculation chooses the previous pass. The engine's keyed sampler chooses the next pass and shows scale 1. The right-edge scrub should sample the end of the pass the panel shows.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direction-dependent boundary convention disagrees with keyed sampling
- confidence: sure

## A bounded glide's stiffness is missing from the motion editor
- where: apps/playground/src/app/PatchPanel.tsx:37 (OPTIONS)
- scenario: Load a glide with bounds and opts.stiffness set to 120. The composition compiler applies 120 to the bound spring, but the motion editor lists no stiffness field, so the author cannot read or change that setting in the patch panel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: motion option lists have diverged
- confidence: sure

## A forward looping voice frozen before its start shows a mid-pass playhead
- where: apps/playground/src/app/PatchPanel.tsx:72 (phaseOf)
- scenario: Use a 1000 ms keys patch with loop enabled, rate 1, freeze set to before, and an elapsed seek of -250 ms. Blits holds the first sample because this forward voice has a first pass. The timeline treats every infinite loop as beginless and puts its playhead at 750 ms. Scrubbing to 250 ms from there also seeks back to -750 ms and leaves the stage frozen, instead of reaching 250 ms in the first pass.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: infinite pass count conflated with a beginless voice
- confidence: sure

## The timeline offers scrubbing after a one-shot has left
- where: apps/playground/src/app/PatchPanel.tsx:313 (PatchPanel)
- scenario: Let a one-shot keys voice without an after freeze finish and then scrub its timeline ruler. The compiled handle still supplies an onSeek callback, but its elapsed is NaN and its seek ignores the write after the voice leaves. The ruler still presents itself as interactive. It should show scrubbing as unavailable for that voice until a score seek brings it back.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: handle existence used as scrub eligibility
- confidence: sure

## Per-channel waits cannot be authored past one minute
- where: apps/playground/src/app/ChannelTiming.tsx:51 (ChannelTiming)
- scenario: Set a keys patch's period to 90000 ms and try to hold scale for the whole patch using the per-channel wait field. The period editor accepts 90000 ms and the engine accepts a 90000 ms wait, but the wait field's range stops at 60000 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: wait field ceiling independent of the supported period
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
