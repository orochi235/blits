## Editing a keys timeline discards authored curve handles
- where: apps/playground/src/blits/keys.ts:122 (stopsOf)
- scenario: Import a keys patch with offset curve handles on a stop, then edit an unrelated key in the timeline. The imported handles reach blits through spec.ts's mixedStop, but the timeline's onChange rebuilds all stops and retains only their phase, delta and ease. The offset path loses its authored handles after the edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: stop reconstruction omits per-channel handles
- confidence: sure

## A delay that spans the key patch collapses intermediate keys onto the last key
- where: apps/playground/src/blits/keys.ts:26 (timeOf)
- scenario: With scale keys at phases 0, 0.5 and 1 in a 1000 ms patch, enter a 1000 ms scale delay in Channel Timing. The timeline assigns both later keys the same time, although blits jumps directly from phase 0 to phase 1 and never visits the middle key at runtime. The timeline then presents the middle key at the endpoint alongside the actual end key, making their markers overlap.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: unreachable keys presented at the same playback time as the endpoint
- confidence: sure

## A child’s opening fade can bring back stale group weight for another subject
- where: apps/playground/src/blits/course.ts:149 (weighing)
- scenario: In a two-column composition, give a group weight 1 on column 0 and 0.25 on column 1. Let a short child target column 0 and finish, then start a fading child targeting only column 1 at a sampled time. The opening mark bypasses the child-weight check for both columns, so the earlier column-0 owner weight can reappear as a one-sample spike. The opening sample should use the owner weight recorded for the subject the new child actually read.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: voice-wide start mark used as subject-specific evidence
- confidence: sure

## The keys timeline previews curved offset paths as straight lines
- where: apps/playground/src/blits/keys.ts:9 (interpolateOf)
- scenario: Import a keys patch with offset stops at [0, 0] and [10, 0] and an outgoing handle [0, 10] on the first stop. Blits bends the offset path upward, but the timeline samples y = 0 throughout the segment because its offset interpolator only sees the endpoints.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: preview interpolation ignores per-stop path handles
- confidence: sure

## A zero-duration keys patch plays but cannot be reopened from a file or link
- where: apps/playground/src/blits/load.ts:66 (patch)
- scenario: Put a constant phase-zero keys patch in a typed composition using the same zero-duration form as site/src/live/examples/light-board.ts. The playground compiler passes it to blits successfully and the exporters serialize it, but file and link import both reject the whole composition because the loader requires a positive period.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts, apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: loader requires a stricter period than the patch constructor
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/weight.ts

<!-- done: 5 findings, files read: 7 -->
