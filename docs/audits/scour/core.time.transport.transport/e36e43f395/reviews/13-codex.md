## A paused transport with no members sleeps through pending tape calls
- where: src/engine/time/transport/transport.ts:392 (Transport.inert)
- scenario: Use a history-backed transport as a clock with no mixes. Pause it at mix time 100, record a named announcement after several more host frames, then seek to a numbered frame before the announcement. After the first resumed host frame, while the announcement is still ahead, the empty transport reports inert at rate 0. A ticker stops syncing it, so the announcement never plays again even though its recorded host time is reachable on the paused clock.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: empty-member inert check bypasses replay readiness
- confidence: sure

## A throwing read during a rebase leaves the new offset on the old host clock
- where: src/engine/time/transport/transport.ts:526 (Transport.cutShort)
- scenario: Sync a mix without history at host time 100, cue a voice so the next frame has work to land, call rebase, and sync at 1000 with a reduce callback that throws before the move. Recovery restores the last timestamp and internal host time to 100 but leaves the 900 ms offset from the failed sync. A subsequent time(110) reads 100 instead of 110, even though the failed sync rolled the clock back to its previous state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: partial host clock rollback omits offset
- confidence: sure

## A failed first sync permanently anchors a paused clock
- where: src/engine/time/transport/transport.ts:668 (Transport.syncAt)
- scenario: Set a mix's rate to 0 before its first sync. Let reduce throw once during sync(100), before the move starts. The transport rolls back to its unsynced clock, but Pace.sync has already anchored the pause at 100. When sync(200) succeeds, now reads 100 even though a clock paused before its first frame should anchor at the first accepted timestamp, 200.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: first-sync pace anchor survives clock rollback
- confidence: sure

## Reapplying a paused rate on successive frames retains an unbounded pace log
- where: src/engine/time/transport/transport.ts:769 (Transport.syncAt)
- scenario: A frame loop applies its current playback rate on each sync. Give its transport a finite history window without a tape, leave the control at rate 0, and continue syncing with increasing host timestamps. Each rate write adds a pace entry at the same mix time. The old numbered frames age out by host time, but the pace entries are only shed by mix time, so the log grows for the entire pause.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: pace retention ignores the age of held frames
- confidence: sure

## A recorded jump cannot wake playback from an earlier paused frame
- where: src/engine/time/transport/transport.ts:869 (Transport.replaysAt)
- scenario: With a mix on a taped transport configured with seek: 'jump', pause at mix time 100, save a numbered frame, advance host time while paused, and seek ahead to mix time 300. Seek back to the saved frame. On resuming with a ticker, the mix can go inert before the recorded jump's host time because replaysAt tests whether the paused pace can reach mix time 300. Regular syncs through the recorded host time would replay that jump and reach 300.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: replay scheduling treats a recorded jump as an ordinary pace crossing
- confidence: sure

## A deferred rate write can skip a sleeping mix's wake when another mix drops itself
- where: src/engine/time/transport/transport.ts:1142 (Transport.setRamp)
- scenario: Sync two idle mixes on a transport and read transport.inert so both sleep. Register a wake listener on the first mix that drops itself, and a listener on the second. Set transport.rate to 2. The first listener splices the live member array during the wake loop and the second mix is skipped, so its listener never sees that rate write.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: wake dispatch iterates the mutable member array
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 6 findings, files read: 1 -->
