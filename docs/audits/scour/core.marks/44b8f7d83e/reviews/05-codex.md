## Arc preflight can approve a replacement its child cue then refuses
- where: src/engine/marks/arc-cue.ts:107 (cueArc)
- scenario: After syncing, cue a top-level owner and set its handle rate to -1 at the current timestamp. At the same timestamp cue an arc under it with an enter spring that names subjects, an explicit part duration, and replaces an earlier tag. The parent is still at local zero, so the arc preflight approves the replacement at elapsed zero. The actual child cue checks the heading through both owners, refuses the replacement at its exact start, and throws after the arc owner has already been cued. The refusal should leave the mix unchanged.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: preflight omits the inherited clock direction
- confidence: sure

## A scheduled fade still advertises marks from the arc parts it will skip
- where: src/engine/marks/arcs.ts:172 (partEnd)
- scenario: Cue a 100 ms enter and a named 200 ms active, then schedule an arc fade at 50 ms over 200 ms. Before the fade begins, marks reports the active start at 100 ms and can report its custom 25 ms mark at 125 ms. Once the fade starts, playingSegments holds the enter alone through 250 ms and the active never plays. The known fade should exclude the skipped part's marks before the fade starts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: part mark cutoff only uses the fade after it begins
- confidence: sure

## Pausing an arc moves its completed enter mark to the pause time
- where: src/engine/marks/arcs.ts:217 (arcMark)
- scenario: Cue an arc at 0 with a 100 ms enter, no fade-in, and an open active part. Sync to 150 ms and set the arc handle's rate to 0. Its in mark was 100 ms, but the next mark query reports 150 ms because the paused clock's inverse returns its current anchor for every earlier elapsed value. The arc finished entering at 100 ms, which is still the time an anchor or mark listing should see.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a completed transition is inverted through the current clock segment
- confidence: sure

## Invalid axis weights leave a partially cued arc behind
- where: src/engine/marks/arc-cue.ts:107 (cueArc)
- scenario: Cue an arc with a valid enter and an active patch writing a three-axis vec channel, with axes configured as { pos: [1, 0] }. The spec type accepts the array and checkCue accepts the part. The Voice constructor rejects the two weights only after the arc owner and enter have been installed. The arc throws but leaves a scheduled enter in the mix, violating its all-parts preflight.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/voice.ts
- size: function
- cause: axis validation runs during construction after arc preflight
- confidence: sure

## A voice started backward never lists a custom mark it first reaches after turning forward
- where: src/engine/marks/marks.ts:156 (insideOf)
- scenario: Cue a single 400 ms pass at rate -1 with a custom mark at local 300 ms. Sync 150 ms after the start, when its local clock reads 250, then set its rate to 1. It first reaches 300 while moving forward 50 ms later. The code still uses the original elapsed of 400 to pick a pass, concludes the mark belongs in pass 2, and omits it from marks and anchors.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass selection assumes the initial clock segment runs forward
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts
<!-- done: 5 findings, files read: 6 -->
