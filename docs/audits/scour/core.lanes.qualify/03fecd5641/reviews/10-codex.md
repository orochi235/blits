## A throwing motion easing can leave qualification committed with the old lanes
- where: src/engine/lanes/qualify.ts:136 (requalify)
- scenario: Read a wide tween with custom easing using lanes until it has a bare sample. Read a different easing or progress to displace that sample from the easing memo. Cue a named stateful patch writing the tween's channel, and have the tween's easing throw once when qualification settles the old sample. The retry can fill the old lane layout without reconsidering the new patch. In a previously whole mix this can omit the new patch from the pose. A retry should qualify the new set of voices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: qualification stamp and touch queue committed before a callback-capable lane departure
- confidence: sure

## An off-lane finder runs before its delayed voice can reach any subject
- where: src/engine/lanes/off.ts:118 (rebuildBounds)
- scenario: Keep a numeric keys voice on lanes and cue a stateful voice on a different channel with a future start, no freeze-before, and a `within` finder. Pull the numeric voice's plotted subjects before the delayed voice starts. Bound marking already calls the delayed voice's finder, and a finder that throws aborts the pull. The general path leaves the pending voice out of every subject chain, so the same pull with lanes disabled reads the numeric voice without calling the finder.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound marking runs finders for voices whose subject chains are not linked
- confidence: sure

## A throwing crowd-row retirement can leave the finished tween contributing
- where: src/engine/lanes/qualify.ts:391 (retouch)
- scenario: Let a named tween with custom easing run in a crowd alongside a keys voice that keeps the same channel laned. After a bare sample, displace the easing memo with another sample and retire the named tween. If its easing throws once when `bury` settles the old sample, `retouch` has already emptied the touch queue. Named retirement does not bump the mix-wide version, so the retry can run the still-occupied crowd row using its cached playing flags. The next pull should remove the retired row and publish only the surviving contributions.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/rows.ts
- size: function
- cause: incremental retirement consumes touches before settling a crowd row
- confidence: likely

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 3 findings, files read: 3 -->
