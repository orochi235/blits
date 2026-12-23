## The cadence check also changes how the pose is read
- where: apps/stress/src/scenarios/timeline/build.ts:137 (readAt)
- scenario: A checkpoint at frame 1 during ordinary forward play is exactly on the 60 and 120 fps grids but between ticks on the 61 and 30 fps grids. The first two references use live bulk pull, while the others use projected probes, which run on a copy with lanes disabled. A discrepancy between the read paths can be reported as a frame-rate-only failure and the affected channel excluded from the edited-versus-fresh comparison. Compare the cadences through the same read path so their disagreement isolates cadence.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: read path selected by grid alignment
- confidence: sure

## Returning to the first frame skips the checkpoint check
- where: apps/stress/src/scenarios/timeline/scenario.ts:38 (sample)
- scenario: After stepping frame 0, a debugger seek can put the reel at exactly zero again, or the editor can scrub mix time back to zero while the reel is on its original clock. These later visits are discarded by the same guard that excludes negative preroll, so the benchmark cannot catch an edited return to the first frame that reads differently from a fresh start.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: zero treated as preroll after frame zero
- confidence: sure

## A backward scrub can stop short of the retained history
- where: apps/stress/src/scenarios/timeline/script.ts:120 (act)
- scenario: After rewinding close to a positive history horizon, start a backward scrub whose next increment crosses it. The seek is refused and leaves mix time unchanged, so every remaining scrub frame retries the same unreachable target and consumes the scrub without reaching the oldest retained frame. Clamp incremental scrubs to the reachable boundary so they can use the history that remains.
- evidence: read
- severity: low
- fix:
- size: line
- cause: scrub target bounded by zero instead of the history horizon
- confidence: sure

## A canceled ramp counts as a reversal before the reel turns
- where: apps/stress/src/scenarios/timeline/script.ts:72 (direction)
- scenario: Start a long ramp from forward to reverse, then issue a forward shuttle command while the reel rate is still positive, as in apps/stress/test/timeline.test.ts. The reversal counter increments when the first ramp is requested even though the reel never travels backward. Count actual turns or label the statistic as requests.
- evidence: read
- severity: low
- fix:
- size: function
- cause: counting target direction instead of observed direction
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 4 findings, files read: 4 -->
