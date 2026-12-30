## A frame that crosses a selected next mark can postpone a running voice's fade
- where: src/engine/time/resolve.ts:261 (pickMark)
- scenario: Start a looping voice at 0 with an out anchor on the next beat. Announce beats at 100 and 300. A sync at 90 puts its out at 100. Sync at 110 and placement runs before the fade transition, so the new cutoff excludes 100 and moves the out to 300. The already scheduled fade at 100 should be underway.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: placement discards a selected next mark before processing the fade it scheduled
- confidence: sure

## A pending next query can get stuck on an announcement before its owner opens
- where: src/engine/time/resolve.ts:117 (resolve)
- scenario: At mix time 0, announce scored beats at 100 and 300. Make an owner starting at 200 and cue a child with a start anchor on the next beat on that score. The resolver remembers 100 before converting it to the owner's clock. The conversion has no answer before the owner opens, but the remembered cutoff keeps selecting 100 on every sync, including after 300. The child should take the usable beat at 300.
- evidence: read
- severity: medium
- size: function
- cause: a selected mark is remembered before it can place the child
- confidence: sure

## An any join can publish a future start while a paused owner hides an earlier alternative
- where: src/engine/time/resolve.ts:83 (resolve)
- scenario: Pause an open owner at local time 0. Give its child an any start anchor on a scored announcement at mix time 200 or a second scored announcement that has yet to arrive. Both the known answer and the unknown member's lower bound are local 0, so the join publishes the start at mix time 200. A follower on the mix clock that starts 100 ms before the child's scored start can now begin at 100. At 110 announce the other branch for 150. The child moves to 150, but the follower has already started on what should still have been an unresolved join.
- evidence: read
- severity: medium
- size: function
- cause: the comparison against an unknown member's lower bound ignores the known member's mix-time floor
- confidence: sure

## A show's derived end can select a different next beat from its start
- where: src/engine/time/place.ts:124 (outTarget)
- scenario: At mix time 100, play a show with its owner backdated to 0 and a kind cue of length 40 that starts 100 ms before the next scored beat. Matching beats at 75 and 150 have already been announced. The start selects 150 and places the cue at 50. While the cue is still pending, its separate end lookup searches from 50, takes beat 75, and computes an end at 15. Placement warns that the cue ends before its start and sets an instant out at 50. The cue's length should give it an end at 90.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: the pending cue resolves its derived end as an independent anchor
- confidence: sure

## A pending next anchor loses a selected voice mark when that voice leaves
- where: src/engine/time/resolve.ts:375 (pickMark)
- scenario: Without history, cue two voices tagged beat to start at 100 and 400, with the first finishing at 110. At 0 cue a follower to start 100 ms after the next beat start. It initially gets 200. Once the first beat leaves, the second is still cued and masks the departure. A sync at 150 moves the follower to 500. The pending follower should keep the beat it already selected and start at 200.
- evidence: read
- severity: medium
- size: design
- cause: the pending pick records only a voice mark's time, while departed candidates are filtered and used only as a fallback
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 5 findings, files read: 5 -->
