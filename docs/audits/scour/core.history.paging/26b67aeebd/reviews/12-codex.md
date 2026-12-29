## Unlimited late booking keeps every scanned announcement in memory
- where: src/engine/history/paging.ts:272 (pageTransport)
- scenario: Keep a booker with `late: Infinity` open on a transport with a store and announce the same kind of beat each second. Even after the booker scans each beat and the store archives it, `bookFrom` is negative infinity, so every beat stays in the live announcement list. Once a beat is no longer a query endpoint and all unlimited bookers have scanned it, its archived copy should be enough. The live list grows indefinitely and each booking scan has to revisit it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: unlimited lateness treated as a retention window
- confidence: sure

## Pruning a scoped touch can change a projection within the memory window
- where: src/engine/history/host-touches.ts:121 (pruneHostTouches)
- scenario: Use input history of 150 ms and a stateless patch that reads host field `x`. At mix time 0, probe a baseline subject with `x = 0`, then touch and probe player with `x = 1`. Restore the live host to 0 and sync at 100 and 200. A projection at 60 still takes its host fields from the retained frame at 0, but pruning removed that frame's scoped snapshot because 0 is below the reach of 50. It reads 0 for player instead of 1. With a store, the scoped row is archived but a projection at 60 is within memory and does not load it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: eviction by frame timestamp ignores the retained boundary frame
- confidence: sure

## A mix-wide touch leaves an unread older scoped touch in force
- where: src/engine/history/host-touches.ts:70 (recordHostTouch)
- scenario: Establish a mix-wide snapshot with `x = 0` in one frame. In the next frame, change `x` to 1 and touch player without probing, then change `x` to 2 and touch the whole mix. Probe player as the only read in that frame. Its stale dirty entry captures 2 as a scoped value and suppresses the mix-wide host log. A projection of another subject for that frame still reads 0 instead of the mix-wide value 2.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dirty scoped entry bypasses the mix-wide generation check
- confidence: sure

## Preparing a numbered frame can omit scoped reads that share the checkpoint time
- where: src/engine/history/paging.ts:445 (scopedHistoryFrom)
- scenario: Record a fixed-step voice checkpoint at mix time 100, pause and probe player after scoped touches that set a host field to 1 and then return it to its baseline of 0 in separate frames at time 100. Resume and read a numbered frame after 100 before the next checkpoint. Once these rows page out, a minimal store returns the last scoped row at or before the requested frame. Both its timestamp and the checkpoint's stepped time are 100, so preparation skips the interval load and omits the earlier value of 1. The in-memory confidence check includes scoped snapshots at the checkpoint time and can report stepped, while the prepared read can report exact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equal mix times treated as proof that no earlier scoped frames are needed
- confidence: likely

## Every compacted announcement leaves permanent in-memory metadata on forward playback
- where: src/engine/history/paging.ts:230 (noteGone)
- scenario: Run a transport continuously with a fixed history window and a bounded store, announcing repeated beats with the same name and tags. Each beat that stops being a query endpoint adds an entry to the slot's gap list. As the store expires old rows the list still keeps one object per compacted beat, so live memory grows with total session length even though the host bounds its archive.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/marks/listed.ts
- size: design
- cause: per-announcement gap index has no retention boundary
- confidence: sure

## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 5 findings, files read: 5 -->
