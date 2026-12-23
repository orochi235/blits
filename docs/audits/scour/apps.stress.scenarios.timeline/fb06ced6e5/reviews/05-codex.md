## Rechecking the same run inflates the checkpoint statistics
- where: apps/stress/src/scenarios/timeline/scenario.ts:67 (check)
- scenario: Play a short run and call its public check method twice without stepping between calls → checked doubles, and framedAt doubles if any checkpoints were unstable. Both counters should describe the checkpoints in the current check, as they do in the deck scenario.
- evidence: read
- severity: low
- fix:
- size: line
- cause: check counters persist across invocations
- confidence: sure

## The cadence check conflates bulk reads with projected reads
- where: apps/stress/src/scenarios/timeline/scenario.ts:82 (check)
- scenario: During ordinary 60 fps playback, a sampled time such as 100 ms is on the 60, 120 and 30 fps grids but between 61 fps frames → readAt uses pull on the aligned references and project().probe on the 61 fps reference. A projection-only discrepancy is reported as a frame-rate discrepancy, and that channel is then excluded from the independent live comparison. Hold the read path constant when attributing a discrepancy to cadence alone.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/build.ts
- size: design
- cause: reference cadence also selects the read API
- confidence: sure

## Shuttle ramps apply the requested duration on two different clocks
- where: apps/stress/src/scenarios/timeline/script.ts:93 (apply)
- scenario: While shuttling forward at 4×, draw a ramp to −2× over 1000 ms with the reel well away from either end → the mix ramps from 4 to 2 over 1000 host ms, while the reel ramps from +1 to −1 over 1000 mix ms. The reel finishes its ramp in about 268 host ms, while the speed is still changing for another 732 ms. The single logged shuttle ramp gives both parts the same duration even though they run on different clocks.
- evidence: read
- severity: low
- fix:
- size: design
- cause: shared duration passed to ramps in different time domains
- confidence: sure

## A backward scrub stalls short of available history
- where: apps/stress/src/scenarios/timeline/script.ts:122 (act)
- scenario: After a rewind lands 10 ms above the retained horizon, start a backward scrub whose per-frame move is 100 ms → seek rejects the first step, and every remaining scrub frame retries the same unreachable target because mix time never moves. Playback stays suspended for the entire scrub even though the last 10 ms of history are available and the scrub could land at the horizon.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incremental scrub targets clamp to zero instead of the retained horizon
- confidence: sure

## Checkpoint sampling drops valid returns to the first reel frame
- where: apps/stress/src/scenarios/timeline/scenario.ts:41 (sample)
- scenario: After forward play starts, a backward scrub reaches mix time zero and restores the reel to exactly zero → the sampler discards every such frame. That makes the original startup frame the only opportunity to check reel time zero, even if returning to that exact boundary produces a different pose. Skip negative preroll while retaining the valid zero endpoint.
- evidence: read
- severity: low
- fix:
- size: line
- cause: preroll filter includes the timeline start
- confidence: sure

## The exact-time reader documents reel time but accepts mix time
- where: apps/stress/src/scenarios/timeline/build.ts:137 (readAt)
- scenario: Use the exported reader with the current playhead just after a reel jump from mix time 1000 ms to reel time 12,000 ms → it projects the mix at 12,000 ms instead of reading the pose currently at reel time 12,000 ms. The current fresh-reference caller works because its two clocks coincide. The helper's contract should identify its argument as mix time and state the clock assumption where the reference calls it.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: line
- cause: mix-time projection documented in reel time
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 6 findings, files read: 4 -->
