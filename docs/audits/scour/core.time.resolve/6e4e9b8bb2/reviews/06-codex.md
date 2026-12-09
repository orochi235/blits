## An owned fade-in whose climb would begin before its owner opens never starts
- where: src/engine/time/place.ts:83 (settle)
- scenario: Cue an owner to open at mix time 100 and a child with `anchor: { in: 20 }` and a 50 ms fade in. The requested full-in time maps to 120, and subtracting the fade gives 70. The owner read at 70 is -Infinity, so the child's pending start stays at Infinity every frame. The placement should use the owner's extended clock to place the climb and allow the child to play once the owner opens.
- evidence: read
- severity: medium
- size: function
- cause: fade placement uses the playback gate to convert a pre-opening time
- confidence: sure

## A backward owner drops the lead time for a child's full-in placement
- where: src/engine/time/place.ts:86 (settle)
- scenario: An owner is cued with `seek: 500` and `rate: -1`. A plain child has `anchor: { in: 200 }` and a 50 ms fade in. The climb must be placed at owner time 250 to finish at owner time 200. Placement computes 250, then uses 200 because it takes the minimum with the unadjusted target even when the child has no arc.
- evidence: read
- severity: medium
- size: function
- cause: the start calculation assumes earlier mix times always have smaller owner readings
- confidence: sure

## A next anchor misses a mark announced as now before the first sync
- where: src/engine/time/resolve.ts:268 (timeOf)
- scenario: Before the first sync, announce `go` without an `at` and cue a voice with `anchor: { start: { with: { name: 'go', resolver: 'next' } } }`. At the first sync placement still reads an unknown mark because the announcement lands afterward. At the second sync the mark's time is already behind the next resolver's cutoff. The voice should start on the first sync, when the announcement takes effect.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/announce.ts
- size: function
- cause: first-frame announcements land after anchor placement
- confidence: sure

## A backward owner's any join rejects an earlier answer that is still possible
- where: src/engine/time/resolve.ts:69 (resolve)
- scenario: A backward owner currently reads 400. A child uses an any join with a known sibling start at owner time 350 and a second start on a scored announcement that has yet to arrive, with no offsets. The join commits 350 and the child starts immediately, since its owner's reading is already above 350. An announcement on a later frame can land while the owner reads 300 and give a smaller answer, so the join should still be pending.
- evidence: read
- severity: medium
- size: function
- cause: the lower bound on an unknown mark assumes a forward owner clock
- confidence: likely

## Read-ahead joins forget member answers learned during replay
- where: src/engine/time/resolve.ts:132 (member)
- scenario: On a history tape, cue a voice waiting on an all join of an announced `beat` using the next resolver and another announcement `ready`. Announce beat for 100, run a frame at 100, then announce ready at 200. Live placement remembers beat's 100 while ready is unknown and can use it once ready arrives. Seek back before either announcement and project forward through the recorded events with a stateful voice causing a stop at 100. The copy can read 100 at that stop, but discards it; by the time ready resolves, beat is behind the next cutoff and the copied join stays pending.
- evidence: read
- severity: medium
- size: line
- cause: the projection guard prevents updates to the copy's own answer map
- confidence: likely

## Pausing an owner changes a sibling's start anchor to the pause position
- where: src/engine/time/resolve.ts:91 (resolve)
- scenario: A running owner has a long-lived child named beat that started at owner time 100. Pause the owner at owner time 500, then cue a sibling with `anchor: { start: { with: 'beat', by: 100 } }`. The sibling belongs at owner time 200 and should already be partway through. The inverse clock maps beat's start to the pause instant, and reading the owner at that instant gives 500. The sibling is placed at 600 and waits for the owner to resume.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: a stopped clock collapses distinct sibling starts during the round trip through mix time
- confidence: sure

## A known late member of all fails to rule out that branch of any
- where: src/engine/time/resolve.ts:112 (leadOf)
- scenario: At mix time 0, place a voice with an any join between a known start at 100 and an all join between a known start at 1000 and an unannounced mark with no offset. The all branch cannot answer before 1000 even if the unknown mark arrives immediately. The any join still leaves the voice pending until time 100, because it treats the unresolved all branch as capable of answering at the current time. This keeps the voice out of marks and advance bookings.
- evidence: read
- severity: medium
- size: function
- cause: the unknown branch's bound discards its known member times
- confidence: sure

## A cross-mix anchor can miss the frame that places its target
- where: src/engine/time/place.ts:63 (place)
- scenario: On a shared transport, create the follower's mix first and the lead's mix second. On score S, the lead waits for the host's go mark and the follower waits for the lead's start. Announce go for time 100 after both cues, then sync the transport at 100. The follower's placement runs while the lead's start is still unknown. The lead starts at 100, but the follower stays pending until a later sync. Both should play at 100 regardless of mix creation order.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/mix/move.ts
- size: design
- cause: placement reaches a fixed point within one mix while each mix places and plays in turn
- confidence: sure

Review limitation. A contract search inadvertently returned excerpts from earlier audit reports. Treat this submission as compromised for a blind overlap estimate. Findings were traced against the frozen source and were not executed.

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 8 findings, files read: 4 -->
