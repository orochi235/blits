## An unknown member can lose an any join before its earlier mark arrives on a stopped owner
- where: src/engine/time/resolve.ts:98 (resolve)
- scenario: Stop an owner's clock at 100, announce scored `later` for mix time 500, then cue a child with `fade: { in: 250 }` and `anchor: { in: { any: [{ with: { name: 'later', score: 's' } }, { with: { name: 'earlier', score: 's' } }] } }`. While the second member is unknown, its lower bound and the first member's answer are both local time 100. The join publishes the in mark at 500 and starts the fade at mix time 250. If `earlier` is announced at 275 for mix time 300, the child has already started and its placement is locked. The join should have waited while the second member could still give an earlier mix time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: join readiness compares local lower bounds without their absolute times
- confidence: sure

## An anchored numeric start misses the host-time wake on a held history drive
- where: src/engine/time/place.ts:169 (startNext)
- scenario: In the held-drive setup from test/engine/time/transport/drive.test.ts, cue the voice with `anchor: { start: 1000 }` in place of `start: 1000`. Once the drive reaches the history floor and is held by a recorded call ahead, the anchored start resolves to Infinity while host time is below 1000. At host time 1000 the drive's wake check only checks `mix.pins` and stirred mixes. The numeric anchor has no pin, so an otherwise idle held drive can skip the frame that would place and start it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts, src/engine/voice/cue.ts
- size: design
- cause: numeric placement is absent from held-drive wake scheduling
- confidence: likely

## Following a sibling's out or end loses its absolute time on a stopped owner
- where: src/engine/time/resolve.ts:282 (pickMark)
- scenario: Stop an owner's clock at local time 100. Give one child an `out` anchored to a scored bell at mix time 300. Its `outAt` correctly resolves to 300. Cue a sibling with `start: { of: 'child', mark: 'out' }`. The mark reader supplies 300, but the resolver categorizes it as a sibling-clock mark, converts it to local time 100 and suppresses the floor. The follower can start on the stopped clock immediately, before the target's out. The same loss applies to its end.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: design
- cause: clock provenance is inferred from ownership for absolute fade marks
- confidence: sure

## All and any select opposite out marks on a backward owner
- where: src/engine/time/resolve.ts:88 (resolve)
- scenario: At mix time 0, cue an owner with `{ rate: -1, seek: 1000 }` and announce two scored marks at 200 and 400. Cue a looping child with `start: 0` and an `anchor.out` joining both scored marks. They resolve to owner readings 800 and 600. `all` picks 800 and fades the child at mix time 200, although the second mark has yet to happen. `any` picks 600 and waits until mix time 400, although the first mark happened at 200.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: design
- cause: joins order local readings as if the owner clock always runs forward
- confidence: sure

## Files read
src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts
<!-- done: 4 findings, files read: 5 -->
