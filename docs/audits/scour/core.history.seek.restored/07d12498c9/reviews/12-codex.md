## Restoring and dropping a value-keyed subject leaves its old record held until another rewind
- where: src/engine/history/seek/restored.ts:196 (sort)
- scenario: Probe string-keyed subjects on a looping stateful voice, drop them, seek to when they were still present, then probe and drop them again on the new branch. Each probe consumes the old leaving from `went`, but `standing` still strongly holds its key, record, and snapshots. Advancing beyond the history window cannot release those copies even after the second drops are paged out or discarded. They should be released when consumed or deleted.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: stale entries in the strong standing list
- confidence: sure

## A grid change can leave expired records behind newer entries in the expiry queue
- where: src/engine/history/seek/leavings.ts:39 (timedTo)
- scenario: On a shared transport, give a member its own 100 ms grid with origin 0. At transport time 90 ms enable a matching transport grid, which starts its cells at 90 ms, and drop a probed subject. At 95 ms turn the transport grid off and drop another probed subject. The member's own grid is back in force, so the leavings in frame order have sample times 90 and 0. Turn off the member grid and sync until the history cutoff lies between 0 and 90. The prefix scan stops at the first entry and leaves the second one unexpired and unpaged. Expiry must be able to select the older sample without discarding the first entry or reversing the order used for historical lookup.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: expiry assumes sampled times increase in frame order
- confidence: sure

## Repeated drops on a gridded pause outlive the frames that recorded them
- where: src/engine/history/seek/leavings.ts:52 (pausedOut)
- scenario: Give a taped mix a 100 ms grid, pause its clock at 50 ms, and continue syncing while probing and dropping subjects. Every leaving is stamped at sample time 0 with its own frame number. The retained paused frames are at clock time 50, but the expiry caller looks up `firstAt(mix.sampled)`, so it supplies the old boundary at 0 or no boundary at all. The time cutoff also stays below 0. New drops keep adding records and no records from the pause are paged or freed as its old frames age out.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: pause expiry uses the sample time to find frames indexed by clock time
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts
<!-- done: 3 findings, files read: 3 -->
