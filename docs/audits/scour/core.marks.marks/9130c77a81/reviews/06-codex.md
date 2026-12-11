## A replacement part can throw after the arc owner has already been cued
- where: src/engine/marks/arc-cue.ts:86 (cueArc)
- scenario: After a mix has synced and gone to sleep, cue an arc with no explicit start and an active glide naming fresh subjects and a `replaces` tag. Preflight treats the sampled time as the owner's start and accepts the active part at offset 0. The real owner cue defers its start until the next sync, so the child's replacement check sees an owner that has not started and throws. The caller gets no handle and the already-created owner stays cued. The preflight should apply the same start rules as the real cue before committing anything.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: replacement preflight omits deferred cue starts
- confidence: sure

## Pausing an arc in its exit moves its reached coast and out marks
- where: src/engine/marks/arcs.ts:222 (arcMark)
- scenario: Cue an arc at 0 with a 100 ms active hold and a 100 ms exit. Sync to 130 ms and set its handle rate to 0. Its coast and out were reached at 100 ms, but without an active exit fade the query uses the current clock's inverse, which reports 130 ms for any earlier position. Both marks should retain the reached boundary, as the arc's in mark does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coast uses the current inverse after an already-reached boundary
- confidence: sure

## Fading an arc during its enter-to-active blend jumps to a different pose
- where: src/engine/marks/arcs.ts:41 (playingSegments)
- scenario: Cue a 100 ms enter and a longer active part with a 40 ms blend. At 90 ms the parts contribute 75% enter and 25% active. Start a 100 ms fade there. As soon as the fade begins, the enter gets full share and the active share drops to zero, even though the fade envelope starts at full weight. The fade should start from the contribution already on screen and avoid introducing a jump.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fade replaces the segment weights using a single part index
- confidence: sure

## An arc can remain live forever after braking backward to its opening edge
- where: src/engine/marks/arcs.ts:153 (settleArcs)
- scenario: Cue a 200 ms arc and sync to 50 ms. Set its rate to -1, then immediately ramp the rate to 0 over 100 ms. The arc travels backward exactly 50 ms and reaches its opening edge at 150 ms. At that frame and every frame after it, the instantaneous heading is 0, so the arc stays live and its completion promises remain pending. Retirement should recognize the backward arrival even when the clock stops at the same instant.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: opening-edge retirement tests instantaneous heading
- confidence: sure

## Turning a backward arc leaves its end mark unknown until it actually ends
- where: src/engine/marks/arcs.ts:242 (arcMark)
- scenario: Cue a 200 ms arc at 0, sync to 50 ms, and set its rate to -1. Its remaining run is fixed and ends at 100 ms, when it returns to local 0. Before that frame the end mark is absent because the query tries to invert the forward endpoint at local 200. At the 100 ms frame retirement reports the end. A mark query or an anchor should be able to use that end before it arrives.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end prediction always uses the forward endpoint
- confidence: sure

## Pausing after a forward turn erases an inner mark the voice already reached
- where: src/engine/marks/marks.ts:199 (insideOf)
- scenario: Cue a 100 ms patch at 0 with `rate: -1`, `seek: 80`, and `marks: { inside: 50 }`. Sync to 40 ms and set the rate to 1. The voice reaches the mark going forward at 50 ms. Sync to 60 ms and pause it. The mark calculation detects the original backward start but takes the new pause anchor at elapsed 60 as the origin of the forward leg. It chooses pass 1 and drops the mark because the voice has one pass. The reached mark should stay at 50 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: uses the latest control anchor for the original forward turn
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 6 findings, files read: 4 -->
