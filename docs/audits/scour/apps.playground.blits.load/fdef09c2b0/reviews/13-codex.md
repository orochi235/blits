## The key timeline shows a gradual transition for a channel that waits through its whole pass
- where: apps/playground/src/blits/keys.ts:26 (timeOf)
- scenario: Add scale keys of 1 and 2 at the ends of a 1000 ms patch, then set scale's wait to 1000 ms in Channel Timing. The timeline puts the keys at 0 and 1000 and samples 1.5 at the midpoint with linear easing. Blits holds the first value until the end and then jumps to the last.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: collapsed delay places endpoints across the entire lane
- confidence: sure

## Editing any timeline key strips authored vector path handles
- where: apps/playground/src/blits/keys.ts:122 (stopsOf)
- scenario: Import a score whose offset keys carry the documented vector handles and whose scale keys are on another lane. Change a scale value in the timeline. Rebuilding the stops preserves each original ease but drops every handle from the offset keys, so playback changes the curved offset path to straight segments even though the offset lane was untouched.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stop reconstruction omits channel handles
- confidence: sure

## The offset key timeline previews straight segments for authored Bézier paths
- where: apps/playground/src/blits/keys.ts:10 (interpolateOf), apps/playground/src/blits/keys.ts:66 (tracksOf)
- scenario: Open a score with offset keys at [0, 0] and [10, 0] and handles bending the segment away from y = 0. The running mix follows the authored curve, while sampling or inserting a key midway on the timeline uses y = 0. The timeline drops the handles when it builds the keys and supplies a straight-line interpolator.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: offset lane only represents linear interpolation
- confidence: sure

## The group weight track drops to zero when a child’s own weight goes to zero
- where: apps/playground/src/blits/course.ts:148 (weighing)
- scenario: Disable lanes and play a group at 0.75 with one active child weighted by a level. Automate that level from 1 to 0 halfway through the child’s pass. The fold still weighs the owner at 0.75 before multiplying by the child’s own zero, so the desk can show 0.75. The group’s score track shows zero because it uses the child’s final effective weight to decide whether the owner was weighed.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/weigh.ts
- size: design
- cause: a zero child weight is treated as an absent owner read
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/weight.ts

<!-- done: 4 findings, files read: 7 -->
