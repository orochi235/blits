## Announced marks accumulate when the final mix does not advance
- where: src/engine/mix/move.ts:94 (moveTo)
- scenario: Put an ungridded mix and then a mix with a one-second grid on a history transport with a short retention window. Announce marks on successive frames and sync at 60 Hz. The first mix advances in each grid cell, while the last mix usually skips its move. Announcement expiry runs only on a move of the last member. With the last member skipped, expired announcements survive until its next grid boundary, even though the earlier mix and the history cutoff have advanced.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/time/transport/transport.ts
- size: function
- cause: announcement expiry tied to a particular member moving
- confidence: sure

## A late sync can give an authored fade precedence over a reversing voice's earlier natural exit
- where: src/engine/mix/move.ts:323 (visitOne)
- scenario: Start a 1,000 ms voice at time 0. At 100 ms ramp its rate from 1 to -1 over 100 ms and schedule an authored fade at 400 ms. With a sync at 200 ms, the turn is recorded and the voice naturally exits when its clock gets back to 0 at 300 ms. With the next sync at 450 ms, the authored fade starts at 400 ms instead. The check for an earlier natural exit runs before `turn`, so `endsAt()` returns Infinity, and `exitBeforeTurn` only checks the forward edge in this case.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: function
- cause: authored fade compared against a clock whose turn has not been applied
- confidence: sure

## A child can miss a natural exit when its owner reverses in the same frame
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: In a group without history, run a 100 ms child forward to 90 ms. Ramp the child from 1 to -1 over 80 ms of group time and the group from 1 to -1 over 120 ms of mix time. The child crosses its end while both clocks still advance. If the next sync is 120 ms later, the group has run back to its original reading and the child is back inside its passes. The owner heading check discards the end crossed earlier, so the child survives a frame that would have retired it with intermediate syncs.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/map.ts
- size: design
- cause: the owner's heading at the end of a frame governs a crossing earlier in the frame
- confidence: likely

## A gridded mix can lose a cross-mix next anchor that is still ahead of its sampling time
- where: src/engine/mix/each.ts:50 (passDepartures)
- scenario: Share a transport without history between an ungridded score mix and a mix with a 100 ms grid. Let a named voice on the score end at 120 ms and sync to 150 ms. Cue an anchor in the gridded mix that asks for the next end of that named voice on the score, and sync again at 150 ms. The anchor's time is 100 ms, so the 120 ms end is still ahead, but the departure cutoff is computed from the score mix's 150 ms sample. The next resolver rejects the end and the cue waits.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/voice/gone/departed.ts
- size: design
- cause: shared score cutoff uses the source mix's sample instead of accounting for the asker's grid
- confidence: sure

## A placement cannot reclaim an index after the drop's paused frames expire
- where: src/engine/mix/plot.ts:46 (place)
- scenario: With in-memory taped history, plot A at index 0 with an array that has room only for A. Pause at mix time 100, drop A, and keep syncing for enough host time and frames that the transport sheds the frames covering the drop. Place B while the mix remains paused. The allocator prunes only by mix time, which is still 100, so it hands B index 1 and `put(B, 0, 0)` throws. The drop can no longer be undone and index 0 should be available. Idle held syncs omit placement pruning, while an ordinary move passes the retained frame to it.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: placement reclamation on a held clock ignores frame expiry until a mix moves
- confidence: sure

## Retrying a frame after a throwing span fit can skip the fit entirely
- where: src/engine/mix/move.ts:114 (moveTo)
- scenario: Start a span with two children and a custom fit that succeeds initially but throws once when the shorter child finishes. The child's natural retirement sets its state to done before asking the span to fit the remaining child into the freed budget. Retry the sync after the transient throw. The exception path files only voices that are still active, and the move loop skips the done child, so the shorter child's retirement never requests the fit again. The remaining child keeps the plan from before the retirement.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/time/spans.ts
- size: design
- cause: retirement commits before a fallible refit that is not recorded for retry
- confidence: likely

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 6 findings, files read: 5 -->
