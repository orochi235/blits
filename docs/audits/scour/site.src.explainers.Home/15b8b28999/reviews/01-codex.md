## Toggling Pulse or Wave disconnects the logo from Tint
- where: site/src/explainers/Home.tsx:76 (scene.attach)
- scenario: With Tint on, turn Pulse off. The replacement player installs its steering callback during render. The old player's effect cleanup then clears the callback, so scrubbing Tint no longer steers the logo.
- evidence: read
- severity: medium
- fix: site/src/explainers/hues.ts
- size: function
- cause: teardown clears a shared callback without checking ownership
- confidence: sure

## Toggling Pulse or Wave jumps the Tint phase
- where: site/src/explainers/Home.tsx:66 (scene)
- scenario: Pause two seconds into the run with Tint on and toggle Wave. The replacement voice starts with seek set to the logo's current phase and the explainer replays the two seconds to restore its position. Tint advances two extra seconds even though its checkbox and the playhead stayed put.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: resampling Tint's phase origin on every scene rebuild
- confidence: sure

## Adjacent lamps' voice pips overlap at mobile widths
- where: site/src/explainers/Mix.tsx:239 (Mix draw)
- scenario: At a 320 px stage width the columns are 24 px apart, but pips are spaced 7 px around each center. Lamp 2's Flicker pip at center +14 and lamp 3's Wave pip at the next center -14 cross order and can overlap, obscuring which lamp each voice reaches.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed pip spacing in fluid columns
- confidence: sure

## Late mute settings reverse the run before the voices finish leaving
- where: site/src/explainers/Mix.tsx:176 (scene.events)
- scenario: Set Mute at to 7.5 s and let the default Boomerang mode run. The 1.5 s fade needs until 9 s, but the explainer turns back at 8 s. The caption promises every voice leaves together, yet the looping voices remain visible at the turn and rise again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mute control permits fade tails beyond the playback window
- confidence: sure

## The handover chart creates unnamed mixes
- where: site/src/explainers/Role.tsx:46 (curve)
- scenario: Open the Role explainer with the debug panel, or switch its Channel control. The chart samples 102 temporary mixes without names, contrary to CLAUDE.md's requirement that every demo mix be named.
- evidence: read
- severity: low
- fix:
- size: line
- cause: curve sampler omits the mix name
- confidence: sure

## The Role plot labels unequal channel results as the same
- where: site/src/explainers/Role.tsx:200 (Role draw)
- scenario: Choose Mul and gain 0.80. Halfway through, the role reads 0.800 and the pile reads 0.810. Their screen positions differ by fewer than 14 px, so the explainer explicitly calls them “the same either way” despite showing different values.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pixel distance is used as a test for numeric equality
- confidence: sure

## The comparison lamp disagrees with the live mix at the same weight
- where: site/src/explainers/Role.tsx:106 (Role draw)
- scenario: Choose Max and gain 1, then pause when B's weight is 0.4875. The sampled comparison reads 0.520 without the role, from the sample at 0.48. Switch off Same role at that playhead and the live lamp reads about 0.513. The hollow marker can also sit off the displayed sloping curve at that weight.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nearest-sample lookup for a continuously varying weight
- confidence: sure

## The gate controls allow overlap instead of a hysteresis band
- where: site/src/explainers/Signal.tsx:18 (config)
- scenario: With Steps selected, set Gate on at to 0.4 and Gate off at to 0.6. At the 0.5 step both conditions are met, and gate's on-first evaluation leaves the lamp lit even after it falls below the displayed off threshold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independently bounded thresholds allow an inverted band
- confidence: sure

## Gate guides use a different vertical scale from the signal trace
- where: site/src/explainers/Signal.tsx:76 (Signal draw)
- scenario: Select Sine and set Gate on at to 0.90. The raw signal is plotted on -0.05 to 1.05, while the threshold line uses 0 to 1. The gate can visibly turn on while the gray line is still below the guide it should be crossing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inconsistent value-to-pixel mapping
- confidence: sure

## Signal lamps show stale samples after debug-panel seeks
- where: site/src/explainers/Signal.tsx:107 (Signal draw)
- scenario: Pause the explainer on a Steps plateau and use the debug panel to advance to a later frame where the folded poses change. Player.follow probes the new poses without appending a trace sample. The lamps still show values from the frame where the explainer paused.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: live display reads trace history instead of the current frame
- confidence: sure

## Signal lamp labels are clipped on narrow stages
- where: site/src/explainers/Signal.tsx:119 (Signal draw)
- scenario: At a 280 px canvas width the lamp text starts around x=255, leaving about 25 px. “Slewed,” “Gated,” and the five-character numeric readouts are clipped against the canvas edge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: side column width does not reserve room for labels
- confidence: sure

## The fade marker is later than the actual fade
- where: site/src/explainers/Voice.tsx:77 (scene.events)
- scenario: With the looping voice fully up, choose Fade out 0 ms and Fade out at 4.5 s. The event runs before the 4.5 s sync and fade() uses the latest synced time, about 4.483 s. The dashed guide marks 4.5 s even though the fade is anchored to the previous frame.
- evidence: read
- severity: low
- fix:
- size: line
- cause: immediate fade uses previous sync as its anchor
- confidence: sure

## Role weight readouts overlap on narrow stages
- where: site/src/explainers/Role.tsx:124 (Role draw)
- scenario: At a 280 px canvas width the two readouts are centered only 42 px apart. Each “weight 0.50” readout spans about 79 px in the 12 px monospace font, so the labels overlap while the first also extends off the left edge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed-width labels centered in narrow lamp columns
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 13 findings, files read: 6 -->
