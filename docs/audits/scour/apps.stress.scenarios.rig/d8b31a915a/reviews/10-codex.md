## Mutating a returned finding changes the result of later checks
- where: apps/stress/src/scenarios/rig/scenario.ts:302 (check)
- scenario: Run the one-frame rig with the wrong-rotation pull used by rig.test.ts. A caller annotates the returned failure by assigning to its writable `what` or `kind` field, then calls `check()` again. The second check returns the caller's edit as if the rig had recorded it. Each returned report should retain the original diagnostics independently.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: line
- cause: report array is copied but finding objects are shared
- confidence: sure

## A 400 ms crossfade can keep the outgoing gaits active for an extra tick
- where: apps/stress/src/scenarios/rig/gait.ts:14 (crossfade)
- scenario: The rig fades into a gait whose weight starts at zero, adding its ordinary 60 Hz increment of just over 1/24 each tick. After 24 additions, the accumulated weight is still just below 1. The leaving gaits get a positive residual on the nominal final tick and are still included in the role fold. If two gaits were leaving, a checkpoint on that tick also counts a three-way blend. Both outgoing weights should reach zero on that tick.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/gait.ts
- size: line
- cause: endpoint clamp depends on a rounded accumulated weight reaching one
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/gait.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 2 findings, files read: 5 -->
