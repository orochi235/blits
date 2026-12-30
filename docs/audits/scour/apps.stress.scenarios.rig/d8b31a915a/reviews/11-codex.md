## Holding the rig clock in the panel produces false blend failures
- where: apps/stress/src/scenarios/rig/scenario.ts:207 (checkpoint)
- scenario: Open the stress page with `?s=rig&panel` and hold the rig clock across a sampled frame. The stress page mounts the panel, and the named rig mix is listed and can be held even without a tape. The browser keeps calling `step`, `read`, and `verify`. The sampled clips in the read stay at the held mix time, but the oracle samples them at `f * FRAME_MS`, so correct rotations and positions accumulate failures. Host-driven gait and reach weights are still valid inputs to the oracle. Clip phase should follow the clock that actually produced the read.
- evidence: read
- severity: medium
- size: line
- cause: checkpoint uses host time for clip phase
- confidence: sure

## The 400 ms gait fade keeps outgoing clips active for a 25th frame
- where: apps/stress/src/scenarios/rig/gait.ts:14 (crossfade)
- scenario: The rig leaves a settled gait for a new gait with zero weight. With the actual frame step and fade duration, 24 additions of `rise` leave the incoming weight just below 1. The outgoing gait still has positive weight after the nominal final tick. The oracle treats positive-weight clips as active, so a checkpoint can count an extra three-way blend when two gaits were leaving. The final tick should zero the outgoing weights and give the incoming clip full weight.
- evidence: read
- severity: low
- size: line
- cause: accumulated rounding at the fade endpoint
- confidence: sure

## Editing a returned finding rewrites the rig's saved report
- where: apps/stress/src/scenarios/rig/scenario.ts:302 (check)
- scenario: After a run reports a failure, a caller adds a display prefix to the returned finding's mutable `what` field. Calling `check()` again returns the caller's edited message instead of the original diagnosis. The copy isolates edits to the array itself but shares the finding records that later calls read.
- evidence: read
- severity: low
- size: line
- cause: shallow copy of mutable findings
- confidence: sure

## Files read
apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/gait.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 5 -->
