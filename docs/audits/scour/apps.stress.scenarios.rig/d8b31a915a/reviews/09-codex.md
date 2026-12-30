## A completed gait fade leaves outgoing gaits active for an extra frame
- where: apps/stress/src/scenarios/rig/gait.ts:14 (crossfade)
- scenario: The normal 400 ms fade from a fully weighted gait into an unweighted gait adds 1/24 per frame. After 24 ticks the incoming weight is just below 1 and the outgoing gait still has positive weight. With two outgoing gaits, the checkpoint can still count a three-way blend at the end of the fade. The destination should have full weight and the outgoing weights should be zero at the 24th tick.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: accumulated rounding at the fade endpoint
- confidence: sure

## Capped findings count repeated samples as separate bones
- where: apps/stress/src/scenarios/rig/scenario.ts:262 (finish)
- scenario: If one bone has a bad rotation at every one of the 30 post-run checkpoints, the first ten entries identify that same bone and the summary says 20 more bones read a bad rotation. No other bone needs to be affected. The summary should count omitted frame-and-bone failures. The position summary has the same problem at line 267.
- evidence: read
- severity: low
- fix:
- size: line
- cause: summary labels sample counts as bone counts
- confidence: sure

## Editing a returned finding changes later check results
- where: apps/stress/src/scenarios/rig/scenario.ts:302 (check)
- scenario: The corrupted-pull case in apps/stress/test/rig.test.ts produces a nonempty result. A caller can edit the first returned finding's what field for display, then call check again. The second call returns the edited wording because both arrays contain the same object. The cached result should retain the original finding.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shallow copy shares mutable finding objects
- confidence: sure

## Files read
apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/gait.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 5 -->
