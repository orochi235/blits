## Checkpoint sampling charges pose reads to step and warms the measured read
- where: apps/stress/src/scenarios/timeline/scenario.ts:45 (sample)
- scenario: During the first 20 eligible frames of an ordinary headless timeline run, the timed step allocates a checkpoint buffer and pulls every clip before the runner starts timing its read. The reported step includes readback and checkpoint copying, and the reported read is a second pull for those frames. Checkpoint readback belongs outside the timed step and should capture the already measured read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checkpoint capture runs inside the timed step
- confidence: sure

## The frame-rate check also changes the read API
- where: apps/stress/src/scenarios/timeline/build.ts:138 (readAt)
- scenario: At a checkpoint on the 60 fps grid, such as reel time 1000 ms, the 60 fps reference uses a live bulk pull and the 61 fps reference uses projected per-clip probes. Any discrepancy between the bulk and projected read paths on that sample is reported as a frame-rate difference and excluded from live verification. The frame-rate comparison needs to hold the read path constant or check read-path parity independently.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: exact-grid shortcut couples read API to cadence
- confidence: sure

## Checkpoints exclude returns to the reel head
- where: apps/stress/src/scenarios/timeline/scenario.ts:41 (sample)
- scenario: An early backward scrub can clamp to mix time 0 and restore reel time 0. The initial forward frame at reel time 0 can be checked, but the later scrub frame at the same reel time is always discarded, so the benchmark cannot detect a pose that fails to restore when scrubbing back to the head.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: frame-zero-only exception for reel time zero
- confidence: sure

## Backward scrubs can stall short of the retained history boundary
- where: apps/stress/src/scenarios/timeline/script.ts:41 (seek)
- scenario: In a long run with a positive history horizon, start a backward scrub less than one scrub increment above that horizon. The first increment targets unavailable history and is refused. Since mix time stays unchanged and sync is suspended, the rest of the scrub repeats the same refused target while consuming its frames. The scrub should reach the earliest retained time before holding there.
- evidence: read
- severity: low
- fix:
- size: function
- cause: scrubs clamp to zero instead of the retained horizon
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 4 findings, files read: 4 -->
