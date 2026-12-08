## The live rig drives its timeline independently of the mix
- where: apps/stress/src/scenarios/rig/scenario.ts:162 (step)
- scenario: Pause or seek the mix from the debug panel → gait switches and IK reach scheduling continue advancing by the runner's frame number. Resuming can reveal a different gait or reach even though the mix was paused. Those events should follow the mix timeline.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-index clock drives gait and reach scheduling
- confidence: sure

## Gait crossfades and IK envelopes run in frame-loop math
- where: apps/stress/src/scenarios/rig/scenario.ts:126 (drive)
- scenario: Advance through a gait change or IK reach → the frame loop calculates the final cue weights and hands them to blits as input values. The demo should author these weight transitions as blits animation so the panel can inspect and replay them.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hand-computed weight envelopes
- confidence: sure

## The rig relies on a debug default for seek history
- where: apps/stress/src/scenarios/rig/scenario.ts:69 (rig)
- scenario: Create and run the rig without a debug registry supplying default history, then seek backward → the mix has no tape to restore the earlier frame. The demo must configure history so it can seek regardless of when the panel connects.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history omitted from mix options
- confidence: sure

## Rig checks skip the quaternions returned to headless callers
- where: apps/stress/src/scenarios/rig/scenario.ts:228 (checkpoint)
- scenario: A lane or output-layout regression writes the wrong quaternion into the packed pull buffer while the same bone still probes correctly → every rotation check passes, but read returns the wrong rotation. The checker should validate the packed rotations it already pulled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rotation oracle checks probe instead of the returned buffer
- confidence: sure

## Quaternion magnitude errors can make a wrong rotation pass
- where: apps/stress/src/scenarios/rig/expect.ts:82 (angle)
- scenario: The reference is [0, 0, 0, 1] and the rig reads [0.1, 0, 0, 1] → the dot product is 1, so the check reports zero angular error even though the read violates the unit-quaternion invariant and its normalized direction differs by about 0.2 rad.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: function
- cause: angular check assumes a valid unit-length result
- confidence: sure

## Animated joints can cross into adjacent rows or clip at the canvas edge
- where: apps/stress/src/scenarios/rig/view.ts:44 (draw)
- scenario: In a grid where height limits figure size, a foot whose rest y is 0.95 can have a positive clip offset of 0.15. The drawing places it at 0.05 + 0.9 × (0.95 + 1.5 × 0.15), or 1.1075 cell heights from the top, crossing into the next row or disappearing below the canvas on the last row. The layout should reserve space for animated offsets.
- evidence: read
- severity: low
- fix:
- size: function
- cause: figure height budgets for the rest pose alone
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts
<!-- done: 6 findings, files read: 4 -->
