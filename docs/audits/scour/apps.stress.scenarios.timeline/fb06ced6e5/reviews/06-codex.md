## The frame-rate comparison switches between two read paths
- where: apps/stress/src/scenarios/timeline/build.ts:137 (readAt)
- scenario: A live checkpoint at an unedited 60 Hz frame lands exactly on the 60 Hz reference grid and typically between frames on the 61 Hz and 30 Hz grids. The 60 Hz reference reads with pull, while the off-grid references read with project().probe(). A disagreement between those APIs on the same pose is reported as a frame-rate-only failure and the affected output is excluded from the live comparison. Hold the reference read path fixed to isolate cadence.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: exact-grid fast path changes the API under comparison
- confidence: sure

## The editor silently spends the rest of a scrub outside retained history
- where: apps/stress/src/scenarios/timeline/script.ts:41 (seek)
- scenario: In a long run with a positive history horizon, a generated backward scrub that starts within one scrub's distance of that horizon eventually requests a time below it. The seek throws and is swallowed. Every subsequent scrub frame retries the same unavailable target from the unchanged mix time, burns a scrub frame and skips sync. The editor should reach the oldest available time and stop the backward scrub there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scrub targets are clamped to zero instead of the history horizon
- confidence: sure

## A shuttle ramp uses different clocks for speed and direction
- where: apps/stress/src/scenarios/timeline/script.ts:94 (apply)
- scenario: While playing at +4×, the seeded ramp can request −4× over 1,000 ms. The mix stays at rate 4 and the reel's ramp from +1 to −1 lasts 1,000 mix ms. The reel has already reached −4× after 250 host ms, although the editor logs a 1,000 ms ramp. The direction part of the ramp should finish on the same host frame as the requested duration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one duration is passed to two clocks with different units
- confidence: sure

## The checkpoint sampler skips every return to the timeline start
- where: apps/stress/src/scenarios/timeline/scenario.ts:41 (sample)
- scenario: Early in a run, a generated backward scrub can reach mix time 0 while history still contains frame 0. The reel returns to elapsed 0, but every such post-start frame is excluded before reservoir sampling. A regression that leaves stale clip output on return to the exact start cannot be found by comparing those frames with the initial reference.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: zero is treated as invalid after the first frame
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts  
apps/stress/src/scenarios/timeline/scenario.ts  
apps/stress/src/scenarios/timeline/script.ts  
apps/stress/src/scenarios/timeline/view.ts
<!-- done: 4 findings, files read: 4 -->
