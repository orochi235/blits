## An unbounded off-lane voice prevents bounded voices from releasing parted subjects' records
- where: src/engine/lanes/off.ts:69 (rebuildBounds)
- scenario: Keep a wide off-lane voice and a disjoint laned voice active alongside a long-lived off-lane voice with a tracked bound. Stream subjects through the bound and probe them at positive weight. Fade each subject out of the bounded voice with `fade({ subject, over: 0 })`, then drop it from the mix. The fade removes the record from `voice.subjects`, so drop cannot find it to delete it from `Bound.reads`. The wide voice sets `offAll`, so subsequent marking also skips pruning. The reads map grows with the number of departed subjects.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: line
- cause: subject retirement leaves the bound's record index populated
- confidence: sure

## Incremental qualification seats array callbacks that full qualification rejects
- where: src/engine/lanes/qualify.ts:386 (retouch)
- scenario: Cue a single-subject callback writing array channels x and y and a keys voice writing y, where both channels have a rest and neither is last. Probe to qualify both voices. Then cue a single-subject callback writing only x. Retouch seats it because x is laned. Full qualification rejects that callback because its only fellow x writer is also a crowd callback, so it closes x and then y. The same set of voices reports different lane decisions depending on whether a probe separated the cues.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lane occupancy substituted for callback eligibility
- confidence: sure

## A bounded off-lane voice can remain in a fade at rest indefinitely
- where: src/engine/lanes/off.ts:32 (markReach)
- scenario: Play a wide bounded patch on a custom nonnumeric channel and a wide keys voice on a separate numeric channel. Keep probing the subjects so the numeric lane stays busy. Include a subject outside the bound whose chain has already created a record for the bounded voice at weight zero. Call `fade({ at: 'rest' })` on the bounded voice without a deadline and keep probing. The outside subject is absent from both the bound query and the nonzero reads map, so its probe skips the general path. That path would mark the record settled even outside the bound. The record counts toward `seen` but never toward `restedCount`, so the fade never finishes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bound reach omits outside records that still need to settle
- confidence: sure

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 3 findings, files read: 2 -->
