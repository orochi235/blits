## A deferred rate change skips a sleeping mix when the first wake listener drops its mix
- where: src/engine/time/transport/transport.ts:1142 (Transport.setRamp)
- scenario: Sync two empty mixes on a transport and read transport.inert to put both to sleep. Register an onWake listener on the first that drops it and a listener on the second that requests a frame. Set transport.rate to 2. The first listener splices the live members array during iteration, so the second mix is never stirred or notified of the new rate.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous wake callbacks mutate the array being iterated
- confidence: sure

## A failed first sync establishes a phantom history frame and birth time
- where: src/engine/time/transport/transport.ts:530 (Transport.cutShort)
- scenario: Give a mix a typed reduce callback that throws on its first call, enable history, and sync at 100. The callback throws before the mix moves, but the transport has already recorded its birth and pushed a frame at 100. Retry successfully at 90 after resetting the host clock. The transport now reads 90, while horizon still reports 100 and the history frames are ordered 100 then 90. The failed first sync should leave the clock unborn.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed sync restores host fields without rolling back the provisional frame
- confidence: sure

## Paused history retains dropped mixes from expired frames indefinitely
- where: src/engine/time/transport/transport.ts:766 (Transport.syncAt)
- scenario: Use history with ms set to 1000 and no store or tape. Sync at 0, advance to mix time 100, and pause there. While continuing host syncs at the held time, repeatedly create and drop a mix. The held-frame cap evicts the old frames at 100, but the frame at 0 stays in memory and every drop passes both retention tests. The dropped array grows for as long as the transport stays paused.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retention uses the oldest frame number as a cutoff for eviction inside the frame list
- confidence: sure

## A transport announcement leaves a sleeping booker without a frame
- where: src/engine/time/transport/transport.ts:366 (Transport.announce)
- scenario: Put a mix with a booker listening for named-score marks on a transport and let its ticker sleep with no pending work. Call transport.announce with a matching score and a future host time inside the booking window. The mark is appended, but neither the mix nor the transport wakes the ticker, so the booker's take waits for an unrelated wake and can miss the mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: announcements bypass wake notification
- confidence: sure

## A grouped negative rate runs history backward without restoring it
- where: src/engine/time/transport/transport.ts:1128 (Transport.setRamp)
- scenario: With history and a tape, sync a mix at 0 and again at 100, then call mix.call('reverse', () => { transport.rate = -1 }). Sync at host time 110. The grouped call installs a negative pace without a reverse drive, so sync appends a frame at mix time 90 after the frame at 100 and moves the current voices instead of restoring the previous state. The documented reverse sync should seek, restore history, and tell onSeek.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: grouped rate writes bypass reverse-drive routing
- confidence: sure

## An empty paused transport sleeps while recorded calls still need frames
- where: src/engine/time/transport/transport.ts:392 (Transport.inert)
- scenario: Run an empty transport with a tape at rate 0, sync at 0 and 100, announce a mark in the second frame, and sync at 200. Seek back to the first frame and sync again before the replayed announcement is due. With rate 0 and no ramp, inert becomes true even though the paused host clock can reach the next recorded call. A ticker stops before replaying the announcement.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty-transport inert check omits pending replay
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 6 findings, files read: 1 -->
