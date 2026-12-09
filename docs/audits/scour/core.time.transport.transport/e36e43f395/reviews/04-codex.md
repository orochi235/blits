## A drop from one booking callback still lets the same mix's other bookers take work
- where: src/engine/time/transport/transport.ts:342 (Transport.book)
- scenario: Register two bookers on one mix with a future hit in range. The first booker's take callback drops that mix. Drop retracts pending bookings via sought(), but the loop still calls sync() on the second booker from its snapshot. That booker can take the future hit on the detached mix, and later transport syncs never revisit the mix to retract it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: attachment checked before the callback loop only
- confidence: sure

## Evicting a tape prefix erases replay timing for a surviving alternate branch
- where: src/engine/time/transport/stamps.ts:119 (Stamps.prune)
- scenario: Record A, then B. Seek back to a frame after A but before B, and record C, preserving B as an alternate future from A. Advance until the transport prunes through A but before either B or C. The tape retains the fork at its new floor, but stamp pruning only rekeys C and deletes B's stamp because its predecessor was A. Seek to that floor and switch to B's branch. Replay now treats B as an unsynced call, so it can run on the first sync after the seek instead of waiting for the host time originally recorded for B.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: pruning preserves timing only for the selected branch at the new tape floor
- confidence: sure

## Seeking back to the drop frame leaves the mix detached
- where: src/engine/time/transport/transport.ts:202 (Transport.undrop)
- scenario: Announce a mark on a mix, sync to a new frame, drop the mix in that frame, then sync again. Seek back by frame number to the frame of the drop. The mix stays detached and its mark stays absent from transport.marks(), although Transport.drop documents that seeking to the drop frame restores the mix as well as seeking before it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: restoration and tape positioning treat the drop as already applied at its frame
- confidence: sure

## A paused transport retains dropped mixes after their history frames expire
- where: src/engine/time/transport/transport.ts:458 (Transport.syncAt)
- scenario: Pause a transport with finite history and no tape, keep syncing it, and repeatedly create and drop temporary mixes on it. Frames.push discards old paused frames by host time, but the mix-time history cutoff stays fixed and every drop has the same mix time. The dropped array retains each full mix indefinitely, including mixes whose drop and every earlier frame can no longer be reached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drop retention ignores frame eviction at a held mix time
- confidence: sure

## A bounded tape can still leave an unbounded stamp map
- where: src/engine/time/transport/stamps.ts:71 (Stamps)
- scenario: Use a history tape with a finite entry limit. Repeatedly seek to the same retained fork point and make a different call at the same point in the run. The tape evicts old alternate branches at its branch limit while its oldest selected entry stays put. Stamps retains each evicted branch's metadata because pruning is by timestamp or predecessor and no cutoff advances past those calls. Memory grows with each edit even though the number of tape entries stays bounded.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: stamp lifetime is disconnected from branch eviction
- confidence: sure

## A replayed drop freezes the mix at the outer sync's host timestamp
- where: src/engine/time/transport/transport.ts:187 (Transport.drop)
- scenario: With taped history and a second mix still attached, sync at 0, 100 and 200, dropping the first mix at 100. Seek to 0 and sync at 400. The drop replays at mix time 100 (host time 300 after the seek), but droppedTimestamp is set to 400. The detached mix reports now = 100 and time(350) = 150. Its time should already be frozen at 100, and when(100) should identify the replayed drop's host time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: drop stores the outer sync timestamp instead of its replay frame's timestamp
- confidence: sure

## A mix loses the playback time up to its replayed drop
- where: src/engine/time/transport/transport.ts:327 (Transport.played)
- scenario: On a taped transport drop one of two mixes at mix time 100, advance to 200, seek to 0, and sync far enough to replay the drop and reach 200 again. The dropped mix played from 0 to 100 on that sync. Its played counter adds nothing because sync counts time only for mixes still attached at the end.
- evidence: read
- severity: low
- fix:
- size: function
- cause: playback accounting uses end-of-sync membership
- confidence: sure

## A bare reverse clock gives the wrong host timestamp for a reachable mix time
- where: src/engine/time/transport/transport.ts:677 (Transport.when)
- scenario: Make an empty transport without history, sync at 100, and set rate to -1. time(110) reads 90, but when(90) answers 100 because the paced inverse treats a steady negative rate like a stopped clock. The clock reaches mix time 90 at host time 110.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts, src/engine/time/clock.ts
- size: function
- cause: the bare reverse clock uses a forward-only inverse
- confidence: sure

## Joining a bare reverse clock gives a mix reverse playback without history
- where: src/engine/time/transport/transport.ts:171 (Transport.join)
- scenario: Sync an empty transport without history, set its rate to -1, then create a mix on it and cue a finite voice. The mix joins successfully and inherits the negative rate. Subsequent syncs move mix time backward directly through the normal forward move path, with no restoration of the voice's earlier state. A transport with a mix requires taped history for negative playback, but that check only runs when the rate is written.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: attaching a mix bypasses the reverse-rate history requirement
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 9 findings, files read: 3 -->
