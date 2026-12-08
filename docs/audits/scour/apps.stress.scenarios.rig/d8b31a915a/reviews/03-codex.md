## Rig drives gait crossfades with a frame counter and manual weight updates
- where: apps/stress/src/scenarios/rig/scenario.ts:126 (drive)
- scenario: When a character changes gait, each call to step applies a fixed weight increment before syncing. The browser demo owns the crossfade and its clock, so panel pause or seek cannot control the transition. Blits cues and weights should own the fade on the mix clock.
- evidence: read
- severity: medium
- size: design
- cause: frame-driven gait state and crossfade weights
- confidence: sure

## Rig computes the reach envelope outside the mix
- where: apps/stress/src/scenarios/rig/scenario.ts:144 (drive)
- scenario: During an arm reach, the demo computes rise, hold and fall from its own frame timestamp and keeps the target in mutable arrays. Scrubbing the mix cannot reconstruct the prior reach and its target. The reach cue should own its timing and target on the mix clock.
- evidence: read
- severity: medium
- size: design
- cause: external reach schedule and envelope
- confidence: sure

## Rig's mix lacks the history required for panel scrubbing
- where: apps/stress/src/scenarios/rig/scenario.ts:69 (rig)
- scenario: Start the rig without a registry history default and open the debug panel afterward. The mix was created without a tape and cannot seek back, despite the demo requirement to configure history explicitly.
- evidence: read
- severity: medium
- size: line
- cause: history option omitted
- confidence: sure

## The browser's display refresh rate sets the speed of the rig
- where: apps/stress/src/scenarios/rig/scenario.ts:164 (step)
- scenario: On a 120 Hz display, the browser calls step once per animation frame and the rig advances 16.67 ms on each call. Clips run twice as fast as they do on a 60 Hz display. The browser demo should sync to the animation frame timestamp, with synthetic timestamps reserved for the stress runner.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: frame index used as browser host time
- confidence: sure

## The rig checks a different rotation read from the one it benchmarks
- where: apps/stress/src/scenarios/rig/scenario.ts:228 (checkpoint)
- scenario: If pull writes the wrong quaternion while probe returns the right one, every rotation check passes and the run's read method still emits the wrong pose. The checkpoint has already pulled the same rotation buffer that read uses, but discards it for the comparison.
- evidence: read
- severity: medium
- size: line
- cause: oracle compares probe instead of the pulled rotation
- confidence: sure

## The angular oracle accepts non-unit quaternions as exact matches
- where: apps/stress/src/scenarios/rig/expect.ts:82 (angle)
- scenario: If the reducer returns twice the expected quaternion, the absolute dot product is 2, which clamps to 1 and yields zero angular error. The check should reject the invalid quaternion and compute angular error on unit rotations.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: function
- cause: unchecked unit-length assumption in dot product
- confidence: sure

## Seeded correctness checks inflate timed rig steps
- where: apps/stress/src/scenarios/rig/scenario.ts:167 (step)
- scenario: Run a short rig benchmark with 30 frames. Many timed steps now include a bulk pull, per-bone probes and the reference blend calculations, while the other steps only drive and sync. Step timings and their tails include the checker instead of measuring the workload consistently.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/run.ts
- size: design
- cause: oracle runs inside the timed step
- confidence: sure

## The rig grid can draw animated feet outside the canvas
- where: apps/stress/src/scenarios/rig/view.ts:44 (draw)
- scenario: When figure size is 90% of the cell height, a foot at rest y=0.95 with a clip offset of +0.09 is drawn at 102.65% of its row height. The segment crosses into the next row or is clipped on the bottom row. Fit the figures using the animated joint extents.
- evidence: read
- severity: low
- size: function
- cause: cell fit uses rest height and excludes animated offsets
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts
<!-- done: 8 findings, files read: 4 -->
