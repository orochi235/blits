## Checkpoint capture charges an extra full pose read to benchmark step time
- where: apps/stress/src/scenarios/timeline/scenario.ts:63 (step)
- scenario: In an ordinary headless timeline run, every retained checkpoint including frame 0 pulls all clip poses and copies six numbers per clip inside the timed step. The runner then times another full read of the same state. The seed-dependent sampling work appears as frame-step latency, and grows with scenario size, although the runner has a post-read verification hook outside both measurements.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: checkpoint sampling runs inside the measured step
- confidence: sure

## The frame-rate comparison also switches between live reads and projections
- where: apps/stress/src/scenarios/timeline/scenario.ts:84 (check)
- scenario: A checkpoint after two ordinary 60 fps steps lies on the 60, 120, and 30 fps grids, but between 61 fps grid points. The first three references use a live pull, while the 61 fps reference projects and probes. Projection also forces lanes off even when the run enables them. Any discrepancy between these read paths is reported as caused by frame rate alone, and the affected channel is excluded from the live comparison. Compare like read paths across grids and check the live and projected paths separately.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/build.ts, apps/stress/src/scenarios/timeline/scenario.ts
- size: design
- cause: checkpoint alignment selects different engine read paths
- confidence: sure

## A single shuttle ramp runs its two halves on different clocks
- where: apps/stress/src/scenarios/timeline/script.ts:94 (apply)
- scenario: With both clocks at rate +1 and the reel away from its head, a generated ramp to −2 over 1000 ms tells the reel to ramp to −1 in 1000 mix ms and the mix to ramp to +2 in 1000 host ms. The reel reaches −1 after about 732 host ms, when the mix is still at about +1.73. The signed playback speed begins reversing early relative to the logged ramp duration and reaches its target through two different ramp phases.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/script.ts
- size: design
- cause: shared duration passed to two different clock domains
- confidence: sure

## A backward scrub can consume all its remaining frames on a refused seek
- where: apps/stress/src/scenarios/timeline/script.ts:121 (act)
- scenario: After a rewind leaves the mix 100 ms above its retained horizon, a generated backward scrub of 2000 ms over 20 frames can reach the horizon on its first step. Each remaining frame asks to seek 100 ms before the horizon, suppresses the refusal, and skips sync. If the initial distance is under 100 ms, the gesture never reaches the boundary at all. Clamp scrub steps to the retained range so the gesture can reach the oldest available position.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/timeline/script.ts
- size: function
- cause: scrub steps clamp to zero without considering the retained horizon
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 4 findings, files read: 4 -->
