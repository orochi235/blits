## A backward ticker clock reading can be skipped by the frame cap
- where: src/engine/time/transport/ticker.ts:185 (frame)
- scenario: Use the documented custom animation-frame clock and a 30 fps cap. Deliver readings 0 and 40, then move the clock back to 35. The second frame syncs at 40 but leaves the cap's grid at about 33.33. The third frame detects the rollback against 40, then skips it because 35 is still ahead of the grid. The rollback should reset the cap and sync at 35.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the cap tests rollback against its pacing grid instead of the last sync
- confidence: sure

## Closing a ticker can call the same wake unsubscribe twice
- where: src/engine/time/transport/ticker.ts:320 (close)
- scenario: A custom Ticked registers an external listener and returns a teardown that also calls its ticker removal, a normal way to funnel subscription cleanup through one path. Close the ticker while that mix is registered once. The teardown runs while the registration is still in the map, so removal deletes it and invokes its teardown again. External cleanup runs twice, even though a removal during close should have no effect.
- evidence: read
- severity: low
- fix:
- size: function
- cause: close leaves registrations accessible to removal while invoking their teardowns
- confidence: sure

## A seek to an earlier frame at the same host timestamp still reports a later mix as joined
- where: src/engine/time/transport/joined.ts:113 (joinedHere)
- scenario: Sync a taped transport twice with the same host timestamp, with no recorded host calls between those frames, and create a mix after the second sync. Seek to the first frame by number. The host timestamp and tape position both match the join, so has(mix) returns true in the frame before that mix was constructed.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/time/transport/transport.ts
- size: design
- cause: a join stores host time and tape position without its frame
- confidence: sure

## Switching back to a retained branch cannot restore its joined mix
- where: src/engine/time/transport/joined.ts:144 (dropReplaced)
- scenario: Join a mix directly on a taped transport after a saved frame, then cue it. Seek before the join and make a host call to start a different branch. Switch the tape back to the original future and play past the join. The original mix was detached and its join deleted, so it stays absent even though the tape still holds its cue. The selected branch should recover the mix at its original join.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/stagger-branches.ts, src/engine/time/transport/transport.ts, src/types/transport.ts
- size: design
- cause: replacing the selected future permanently discards its mix even while the tape retains the branch
- confidence: sure

## A new branch overwrites a sleeping fade's recorded wake on the old branch
- where: src/engine/time/transport/doze.ts:45 (cutWakes)
- scenario: Start a fade at rest at 1000, sync to wake it at 2000, and record a later host call so the tape has a future to keep. Seek to 1500 and make a different call. The branch cut writes 1500 into the old wake object, and the next sync writes the new branch's wake there too. Seek back before the fade, select the original future and replay. The fade's taped call still refers to that same wake object, so the original fade can start at the new branch's wake instead of 2000.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: the waiting ramp and the taped closure share mutable wake metadata across branches
- confidence: sure

## A bounded tape without eviction notices leaves discarded branch stamps in memory
- where: src/engine/time/transport/stamps.ts:174 (Stamps.prune)
- scenario: Use a TapeMaker with bounded branch retention that omits the optional eviction notices. Keep a root call, repeatedly replay to that fork, and record a replacement future at the same host time, as in the bounded-tape test in test/taperate.test.ts. While the root stays oldest, discarded future entries remain in the stamp map indefinitely. Even if pruning runs at that floor, the abandoned entries have timestamps and predecessors at or above it. Repeated editing grows the metadata map beyond the tape's retention bound.
- evidence: read
- severity: low
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: floor-based cleanup cannot see alternate-future eviction
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 4 -->
