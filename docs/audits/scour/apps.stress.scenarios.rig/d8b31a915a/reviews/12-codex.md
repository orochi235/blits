## Editing a returned finding changes later check results
- where: apps/stress/src/scenarios/rig/scenario.ts:302 (check)
- scenario: When the rig detects a mismatch, a caller can annotate the first returned finding by assigning to its mutable `what` field. The next check returns that edited message because both result arrays contain the same record. It should return the original diagnostic from the completed check.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: shallow array copy shares mutable finding records
- confidence: sure

## Holding the rig in the stress panel makes its oracle report false clip mismatches
- where: apps/stress/src/scenarios/rig/scenario.ts:208 (checkpoint)
- scenario: Open the stress page with `?s=rig&panel`, select the named rig mix in the panel, and hold it through a sampled frame. Contrary to the earlier ruling's premise, `apps/stress/src/main.ts` mounts the panel and continues calling `verify` while held. The hold freezes the mix's clip clock, but the checkpoint samples clips at the advancing host frame's time, so even a body bone with a steady gait weight can produce a false position or rotation failure. The oracle should sample at the time the mix read, using the host weights for that frame.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: checkpoint uses host time for clip phase
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/gait.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 2 findings, files read: 5 -->
