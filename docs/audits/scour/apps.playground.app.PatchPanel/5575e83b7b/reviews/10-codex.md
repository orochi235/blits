## Scrubbing to the end of the final pass misses its terminal key
- where: apps/playground/src/app/PatchPanel.tsx:97 (elapsedForPhase)
- scenario: Give a 1,000 ms non-looping forward keys patch a scale delay of 1,000 ms, with scale 1 at the start and 1.5 at the end. Enable freeze after and pause at mid-pass. Scrub the ruler to 1,000 ms. The seek goes just before 1,000 ms, where the delayed channel still holds 1. The final ruler position should seek to the terminal key and show 1.5.
- evidence: read
- severity: medium
- fix: apps/playground/test/phase.test.ts
- size: line
- cause: terminal pass end treated as a shared pass boundary
- confidence: sure

## The key editor changes the incoming curve on other channels at the same stop
- where: apps/playground/src/app/PatchPanel.tsx:365 (PatchPanel)
- scenario: Open a patch with scale and opacity on the same ending stop and different per-channel eases. Select the scale key and change its “curve in”. Editing this selected scale key writes the shared stop ease, overriding opacity's curve too. Selecting a single key should edit that channel alone, or the editor should explicitly expose the shared stop and the affected channels.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/KeyEditor.tsx
- size: function
- cause: single-channel key editor writes a shared stop property
- confidence: sure

## A selected key survives replacement of the entire patch
- where: apps/playground/src/app/PatchPanel.tsx:258 (PatchPanel)
- scenario: Select the second scale key of a keys patch, switch to wave, then switch back to keys. The kind change creates a blank patch but leaves the old channel and index selected, so the editor silently selects the second key of the new patch. A newly created patch should start without the old patch's key selection.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: line
- cause: patch replacement retains positional selection
- confidence: sure

## The right edge of a reverse loop pass shows the next pass's first key on stage
- where: apps/playground/src/app/PatchPanel.tsx:98 (elapsedForPhase)
- scenario: Use a two-pass 1,000 ms keys voice at rate -1, with scale 1 at phase 0 and 1.5 at phase 1. While the voice is in the first pass at elapsed 500 ms, scrub that pass to its right edge. The handler seeks to exactly 1,000 ms, and the playhead displays phase 1 because it asks `phaseAt` for reverse edge handling. The engine's keyed readers call `phaseAt` without that flag, so the stage reads phase 0 and shows scale 1. The scrub and the playhead should agree with the engine on the pose at that boundary.
- evidence: read
- severity: medium
- fix: apps/playground/test/phase.test.ts
- size: function
- cause: panel and keyed readers choose opposite sides of the reverse pass boundary
- confidence: sure

## The wave phase spinner can disable a valid wave with one step
- where: apps/playground/src/app/WaveFields.tsx:32 (waveNodes)
- scenario: Create a wave with the default phase 0 and decrement its phase once. The control offers a 0.05 step with no 0–1 range, and the write accepts -0.05. The compiler then omits the wave and displays a phase error. The spinner should stop at the documented endpoints so routine stepping keeps the wave playable.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/WaveFields.tsx
- size: line
- cause: phase control omits the supported range
- confidence: sure

## The patch ease help gives the wrong precedence for a channel override
- where: apps/playground/src/app/PatchPanel.tsx:397 (PatchPanel)
- scenario: Set the scale channel ease to steps, leave its stops without explicit eases, and edit the patch ease. The help says the patch ease applies to every segment without a stop override, but scale keeps its channel ease. The help should describe both overrides so users can tell why the patch ease did not change the segment.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: line
- cause: help omits per-channel precedence
- confidence: sure

## A bounded glide's spring-back stiffness cannot be edited
- where: apps/playground/src/app/PatchPanel.tsx:37 (OPTIONS)
- scenario: Open a composition with an offset glide whose options include `from: [0, 0]`, `velocity: [200, 0]`, `bounds: [[-20, -20], [20, 20]]`, and `stiffness: 250`. The compiler accepts and uses the stiffness but the patch editor offers no field to inspect, change, or clear it. Spring-back stiffness is a supported bounded-glide option and should have a row alongside bounds.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: line
- cause: glide editor's option list omits stiffness
- confidence: sure

## Motion fields suggest scalar input for a color motion
- where: apps/playground/src/app/PatchPanel.tsx:422 (PatchPanel)
- scenario: With the default replace color rule, choose color for a tween and clear its From field. The placeholder displays `0 or (s) => …` because the channel has no rest. Entering the suggested 0 is rejected because color motion requires four numbers. The placeholder should show an example of the accepted value shape.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: generic zero fallback ignores color motion's four-axis input
- confidence: sure

## A fully delayed lane's graph shows its last key taking effect too early
- where: apps/playground/src/app/PatchPanel.tsx:300 (PatchPanel)
- scenario: In a keys patch with period 1,000 ms, drag the last scale key to 750 ms, then set the scale delay to 1,000 ms and switch to graph mode. The panel gives Timeline the last key at its authored 750 ms and its graph segment reaches that key's value there. The engine holds the first value until 1,000 ms before jumping to the last value, as the panel's own hint says. The authored marker can stay at 750 ms, but the graph should show the jump at the end of the period.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: one timeline track serves both authored key placement and playback graph
- confidence: likely

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 9 findings, files read: 7 -->
