## The rig drawing reserves columns for characters that do not exist
- where: apps/stress/src/scenarios/rig/view.ts:42 (draw)
- scenario: Run at size 0.1 for one character on a 400 by 80 canvas, as in the drawing test → the grid creates two columns, puts the character's rest center at x=100, and leaves the right half empty. A one-character grid should use one cell centered at x=200.
- evidence: read
- severity: low
- fix:
- size: line
- cause: column count is uncapped by population
- confidence: sure

## Panel holds freeze clip time while the rig keeps changing gait and IK
- where: apps/stress/src/scenarios/rig/scenario.ts:162 (step)
- scenario: Open the stress page with the panel, select the rig, and hold its mix before a gait change or reach. The panel holds the transport at rate zero, but the browser still calls step with advancing frame numbers. The gait weights and IK envelope advance on those frames, so the held pose changes. At sampled frames the checker also predicts clip samples at the advancing workload time instead of the held clip time, reporting discrepancies on a correct fold.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: workload frame time is used for both host inputs and expected clip time under panel controls
- confidence: sure

## The rig updates its gait and arm weight inputs without reporting their changes
- where: apps/stress/src/scenarios/rig/scenario.ts:159 (drive)
- scenario: During a gait crossfade drive changes W and therefore changes the values returned by body and armRot. During a reach it also changes armRot through H. Only ik receives touch, so the other signals have no change stamp. The next advancing sync normally conceals the omission, but a held transport or a read triggered by the IK notification can observe changes to the notified input without invalidating same-frame cached readings of the other inputs.
- evidence: read
- severity: low
- fix:
- size: function
- cause: only one of the independently wrapped inputs is notified
- confidence: likely

## Rechecking a rig mutates the previous findings and can duplicate its summaries
- where: apps/stress/src/scenarios/rig/scenario.ts:270 (check)
- scenario: Use the existing rig test's pull fault injection and call check twice after playback, retaining the first result. The fault exceeds the detail cap, so the second check steps another 30 checkpoints and appends another overflow summary to the same array already returned to the caller. The first result retroactively changes and the second contains both the old and updated summaries. A completed run's findings should remain a stable result when read again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finalization mutates and returns the shared findings array on every call
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 4 findings, files read: 4 -->
