## Past host-time queries lose the reverse drive that actually played
- where: src/engine/time/transport/transport.ts:1260 (Transport.time)
- scenario: On a transport with a tape and at least 200 ms of history, sync at 0 and 100 at rate 1, set rate to -1, then sync at 110 and 120. The mix shows 90 at host time 110 and 80 at 120. After the second reverse sync, time(110) reads the restored forward pace with the current offset of 40 and returns 70. The earlier reverse frame is still part of the retained drive and should read 90. A mix dropped at 120 gives the same wrong past answer even though its stopped copy retains the drive.
- evidence: read
- severity: medium
- size: function
- cause: past timestamps bypass the retained drive clock
- confidence: sure

## A forward drive counts the same advance twice if paging throws after landing
- where: src/engine/time/transport/transport.ts:683 (Transport.cutShort)
- scenario: On a taped transport with a 100 ms history and a store, cue a short voice, sync until it has left but is still inside memory, then reverse a little without going back before its departure. Set rate to 1 and sync forward far enough that the gone voice is paged. If the store throws on that write, the forward seek commits its landing and reports the error after landing. driven has already called played for the committed advance before delivering that error. syncChecked then calls cutShort, which calls played again for the same interval. A consumer using the difference in Mix.played gets twice the elapsed time.
- evidence: read
- severity: medium
- size: function
- cause: the sync recovery path recounts a committed drive advance
- confidence: sure

## A seek from the first drop cancellation can leave the other bookers scheduled
- where: src/engine/time/transport/transport.ts:759 (Transport.unbook)
- scenario: Put two bookers on one mix on a taped transport and give each an unplayed booking at host time 500. Drop the mix at 100. Have the first booking's cancel callback seek the transport ahead to mix time 200. The nested seek leaves the mix dropped, so its bookers are absent from the nested seek's cancellation list. The outer drop stops iterating when the seek generation changes, leaving the second booking scheduled even though its mix was dropped.
- evidence: read
- severity: medium
- size: function
- cause: a nested seek interrupts drop cleanup even when the mix stays dropped
- confidence: sure

## Files read
src/engine/time/transport/transport.ts

<!-- done: 3 findings, files read: 1 -->
