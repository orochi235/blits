## Signal clips its newest plot samples and leaves the trace at full strength while the lamps settle
- where: site/src/explainers/Signal.tsx:35 (Signal)
- scenario: Play the sine input at ordinary browser frame timestamps, then switch windows while Slewed and Gated are lit. Live history timestamps are the actual times at which the mix was read, while frame.t is rounded down to the 60 Hz grid. The trace clips the newest sample beyond its right edge, and its exact-time test skips the settling multiplier on that sample. The lamps settle but the trace still shows the live output. The plot's “now” edge and settling should use its latest recorded sample.
- evidence: read
- severity: medium
- size: line
- cause: grid time used to identify and plot actual-time samples
- confidence: sure

## Score offers cuts that can disappear during live playback
- where: site/src/explainers/Score.tsx:58 (scene)
- scenario: At the default tempo and lag, select the last finite cut, 11150 ms. The fixed-step tracks preview cuts line 2 there, 10 ms before its natural fade. If live animation misses that frame and next syncs after 11160 ms on the mix clock, the line has already started its natural fade and the untimed fade call leaves it in place. The answer then starts on the uncut schedule even though the displayed tracks and run duration use the cut schedule. The selected cut should take effect at its configured time in both paths.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts
- size: function
- cause: planned cut applied as an untimed fade after a live sync
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx
site/src/explainers/signal/scene.ts

<!-- done: 2 findings, files read: 4 -->
