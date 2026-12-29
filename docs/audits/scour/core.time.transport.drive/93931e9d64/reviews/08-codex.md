## New host-time starts can fire early while a reverse drive is held
- where: src/engine/time/transport/drive-host.ts:11 (heldHost)
- scenario: With a pace established, run a taped mix backward to its history floor and keep a later tape call ahead. At host timestamp 1000, with the seek having restored host coordinate 200, cue a voice with start 1100 on the held mix. The cue converts 1100 using the seek's offset, giving 300, but the held drive compares that pin with its advancing host coordinate, which is already 1000. The voice can start at cue or on a sync still before 1100. The cue and its landing need to use the same host-time mapping.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/time/resolve.ts
- size: design
- cause: cue timestamps and held pin checks use different host coordinates
- confidence: sure

## A seek listener can leave the drive landing voices in the wrong frame
- where: src/engine/time/transport/drive.ts:52 (driven)
- scenario: Reverse to the floor in a sync that also reaches a pending host-time pin. In a one-shot onSeek listener, seek forward by mix time to a point short of the next taped call where that pin is still pending. A listener seek reanchors the same Drive object, so the identity check passes and the outer sync calls land with the old floor time. That ticks and moves the members back to the outer seek's time even though the listener's seek won and the drive clock now reads its destination.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached seek target reused across a reentrant listener
- confidence: sure

## Membership treats two different frames at one host timestamp as the same join point
- where: src/engine/time/transport/joined.ts:40 (joinedHere)
- scenario: On a taped transport with an existing mix, save a frame at timestamp 100, sync again at 100 to begin a new frame, and join a second mix before making any new taped call. Seek to the saved frame. The host time and tape predecessor match the join, so has(second) returns true although that frame predates the join. The same ambiguity occurs in the new frames created for work while a reverse drive holds.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: join records host time and tape predecessor but omits frame identity
- confidence: sure

## Separate branches can overwrite each other's call stamps on a tape without entry IDs
- where: src/engine/time/transport/stamps.ts:129 (Stamps.put)
- scenario: With a branching tape that omits optional idAt, record calls at host times 100, 200, and 300. Seek to a frame before 100 and fork with a call before 100, then record calls at 200 and 300 on the new branch too. The calls at 300 both use the key "200 300". The sibling check only sees alternatives at the current fork, so it does not prevent this collision several calls down. Switch back to the original branch and replay it. Its third operation is replayed with the new branch's stamp, which can carry a different frame, mix time, and read phase.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/history/tape/stagger-branches.ts
- size: design
- cause: adjacent timestamps do not identify a call across branches
- confidence: sure

## A held reverse drive overlooks numeric start anchors when their host time arrives
- where: src/engine/time/transport/drive.ts:58 (driven)
- scenario: Use the held-drive setup in test/engine/time/transport/drive.test.ts, replacing the future start with anchor: { start: 1000 }. Retain the later tape call so the drive stays installed at the floor. After an earlier sync has cleared stirred, sync at 1000 and keep syncing. The numeric anchor uses the same host-time lookup as a pin but is tracked as an anchor, so pinReached never sees it and placement never runs when it becomes due. The voice should start in the held frame whose sync reaches 1000.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: held drive checks only pins for newly due placement
- confidence: sure

## A drive can hand off without landing a host-time start due in that sync
- where: src/engine/time/transport/drive.ts:73 (driven)
- scenario: Run a taped mix at 0.5, with a pending start pinned to host time 450. At host time 300 and mix time 150, set rate to -1 and ramp to +1 over 200 ms. Sync directly at 500, with enough history that the ramp's minimum of 100 stays above the floor. The drive ends back at 150. While processing the frame it still maps the pin through the original pace, where 450 is ahead. Then it clears the drive and advances host time to 500 across a hold without placing again. The voice is still pending after the sync that passed its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handoff advances host time after the final placement pass
- confidence: sure

## Files read
src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts

<!-- done: 6 findings, files read: 4 -->
