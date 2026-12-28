## A shared frame that throws can skip an entire mix on retry
- where: src/engine/mix/each.ts:39 (advances)
- scenario: Put A and B on one transport, sync at 0, and give B an unanchored voice scheduled to start at 100. After a clean intermediate sync clears B's stir, let B's reduce throw once on sync(100). A has already written the shared clock to 100, while B's move has stopped before touching its voices. Retrying sync(100) sees an unchanged clock and B has no stir, pin or anchor, so B's voice stays pending at its start.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: advancement compares the shared clock instead of the mix's last completed move
- confidence: sure

## An inactive last member delays expiration of transport announcements
- where: src/engine/mix/move.ts:138 (placesLast)
- scenario: On a history transport, join an ungridded mix before a mix with a 1000 ms grid, and keep 100 ms of history. Announce marks and sync repeatedly within a grid cell after those marks age past history. The ungridded mix moves but cannot run landAnnounced, and the last member does not move, so expired announcements stay in the transport until the last member finally moves.
- evidence: read
- severity: low
- fix: src/engine/mix/each.ts, src/engine/time/transport/transport.ts
- size: function
- cause: cleanup is tied to the last registered member rather than completion of the placement pass
- confidence: sure

## Paused history keeps dropped subject indices after their frames expire
- where: src/engine/mix/move.ts:682 (forgetHeld)
- scenario: With finite in-memory history and a paused mix, drop a plotted subject and let advancing host syncs age its frame out of the held frame window. Hold the mix there. The full move path prunes parked indices with the first retained frame, but idle held syncs omit it, so the expired index remains parked. A subsequent place only prunes by time and gives out a fresh index, potentially beyond the plotted array where put throws, even though the old index can no longer be recovered by seek.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/plot.ts
- size: function
- cause: held frames and place omit frame-based placement expiry
- confidence: likely

## A fade that ends before the last pass can report played true
- where: src/engine/mix/move.ts:351 (visitOne)
- scenario: Start a 100 ms one-shot at 0, sync to 50, and call fade({ over: 20 }). The voice is gone at 70. A sync at 75 resolves played false, but skipping that sync and landing at 120 first calls play(true) from the elapsed clock and only then retires the voice at 70. Its completion result should be false in both runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass completion is processed before an earlier fade completion
- confidence: sure

## A reversible frozen voice can complete a pass without resolving played
- where: src/engine/mix/turn-exit.ts:21 (exitBeforeTurn)
- scenario: Start a 100 ms one-shot with freeze: 'after' at 0 and ramp its rate from 1 to -1 over 800 ms. Its elapsed time passes 100 going out, peaks at 200, and is back below 100 at 700. Sync straight to 700 and played remains pending, because exitBeforeTurn ignores freeze edges and visitOne checks only the return leg. An intermediate sync at 200 resolves played true. The voice should record the completed pass even when the frozen interval falls between frames.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: detecting earlier pass completion is coupled to starting a fade
- confidence: sure

## An owner's turn can hide the completion of its child's last pass
- where: src/engine/mix/move.ts:306 (visitOne)
- scenario: Give an owns() owner a 100 ms one-shot child and a separate looping child, both starting at 0. At mix time 50 ramp the owner's rate from 1 to -1 over 400 ms. Its clock reaches 150 and returns below 100 by mix time 425. Sync straight from 50 to 425 and the one-shot still plays, while syncing at 150 on the way settles and removes it. The child has no ramp of its own, so it never gets the pre-turn exit check.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts, src/engine/time/map.ts
- size: design
- cause: earlier exits are checked only for the child's own rate ramp
- confidence: likely

## A gridded paused mix keeps subject records after their frames expire
- where: src/engine/mix/move.ts:667 (forget)
- scenario: Give a mix a 100 ms grid and finite history, sync it at 0 and 50, then set its rate to 0 at 50. Repeatedly probe and drop subjects under a looping voice while advancing host sync timestamps. Leavings carry sampled time 0 and the new frame numbers. The transport expires frames in the run at exact time 50, but forget and forgetHeld look up firstAt(0), which never advances with that run. Old leavings accumulate throughout the pause.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts
- size: function
- cause: the paused-frame cutoff is looked up by rounded sample time
- confidence: sure

## A thrown span fit can lose the refit caused by a child finishing
- where: src/engine/mix/move.ts:113 (moveTo)
- scenario: Finish a span child in a sync while siblings still need the span's fit, and let that fit throw once during retirement. The child is already done when control reaches moveTo's catch. The catch refiles only non-done voices and does not preserve the unfinished refit. On retry the child is skipped, so its original end never triggers that fit again and sibling marks can retain the wrong times. The throw-once sweep in test/hardening/callbacks.test.ts names seed 2297 for this mismatch.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/time/spans.ts
- size: function
- cause: retirement commits before its refit and retry only reschedules visits
- confidence: likely

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 8 findings, files read: 5 -->
