## An enter skipped by the arc's initial seek still replaces a playing donor
- where: src/engine/marks/arc-cue.ts:121 (cueArc)
- scenario: While a tagged donor plays, cue an arc with a 100 ms spring enter that replaces the donor, a 300 ms active part, no blend, and seek: 200. The enter has a nonempty segment and its start is before 200, so the replacement passes validation. The cue takes the subject from the donor even though the arc opens 100 ms into active and the enter has no share. Skipping the enter should leave its donor playing.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: replacement checks segment length and start but ignores its end
- confidence: sure

## An open arc silently drops a replacement from an exit that can still play
- where: src/engine/marks/arc-cue.ts:119 (cueArc)
- scenario: Cue an arc with hold: 'open' and a 100 ms spring exit with subjects and replaces. Because the exit's provisional start and end are both Infinity, cueArc deletes replaces. Calling release schedules and plays the exit without its takeover. The same exit in an arc with a finite hold ahead is explicitly refused because a replacement must start at its cue. An exit that can play after release should receive the same validation.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: a provisional infinite start is treated as an empty segment
- confidence: sure

## Timing omits the pass length when a voice leaves as its owner reaches the remap from outside
- where: src/engine/marks/course.ts:486 (paceAt)
- scenario: Give a forward owner seek: -40 and an eased remap with window: [100, 200] and length: 100. Cue a looping 100 ms child on it, then end the child with a zero-length fade at mix time 40 and inspect its timing after it has left. At departure the owner's elapsed time is 0. The child came along the straight extension at rate 1, which paceAt correctly uses for rate, but paceAt flags the curve on the far side of the boundary as bending its clock. Timing returns an undefined pass instead of 100 ms on the historical side.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the remap bend test uses the outgoing direction for a departed voice
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/course.ts
src/engine/marks/marked.ts

<!-- done: 3 findings, files read: 3 -->
