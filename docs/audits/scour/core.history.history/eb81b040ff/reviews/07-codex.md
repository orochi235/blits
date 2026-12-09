## A failed store page permanently removes host, input and band history
- where: src/engine/history/history.ts:113 (older)
- scenario: With a history store and a changing recorded input, advance until an old input sample must be paged. If the store throws before accepting that batch, `older` has already spliced the samples out. After the store recovers, the next probe cannot retry the lost samples and a prepared read sees a hole. Host fields and band logs use the same remove-before-write path.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: eviction before store acknowledgment
- confidence: sure

## Recorded host fields lose shared object identity across fields
- where: src/engine/history/history.ts:291 (recordHost)
- scenario: Give a patch two declared host fields that refer to the same plain point, and have it return 1 when the two points are identical by reference. Probe live, advance to another frame and project back with input history. The live patch sees the shared reference, while the historical patch sees two independent clones and returns 0. Changing one field to a distinct point with the same coordinates is also invisible to history's change detection.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: separate clone graph for each host field
- confidence: sure

## Repeated syncs at one timestamp discard numbered frames before they age
- where: src/engine/history/frames.ts:45 (Frames.push)
- scenario: Call ordinary `sync(100)` and probe repeatedly with history enabled, for example to land and read several updates without additional wall time. Over 32 such frames the oldest same-timestamp frames are spliced out, so a read by a previously returned frame number fails despite zero elapsed host time and a positive history window.
- evidence: read
- severity: low
- fix: src/engine/history/frames.ts
- size: design
- cause: count-based eviction bypasses the host-time retention window
- confidence: sure

## Paused control pruning removes the seed for the earliest retained frame's strict read
- where: src/engine/history/history.ts:129 (prunePaused)
- scenario: During a rate-zero run give a voice an early weight of 0.25 on one frame, then read the next frame before writing 0.75 late on it. After sustained syncs age the first frame out in a chunk whose successor is that next frame, make another weight write. Pruning keeps the successor's late 0.75 entry and removes the earlier 0.25 entry. Projecting the earliest retained frame excludes its late write and falls back to older controls, or to the late write itself, instead of returning 0.25.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: pruning treats the first retained frame's late entry as a strict-read seed
- confidence: sure

## Snapshots accumulate for the entire pause with an every-frame history interval
- where: src/engine/history/history.ts:431 (remember)
- scenario: Keep the mix at rate 0 and use the stateful patch and `history.every: 0` setup from `test/engine/history/tape/project.test.ts`, which seeks the handle and probes on each sync to force a fresh copy. As the host clock progresses, old numbered frames expire but their snapshots never do during the pause. Every snapshot has the current mix time, which stays above the mix-time pruning threshold.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: snapshot expiry uses only mix time
- confidence: sure

## Paging drops intervening announcements from public mark listings
- where: src/engine/history/paging.ts:202 (pageTransport)
- scenario: Announce three marks with the same name, score and tags at host times 100, 200 and 300, then advance far enough that all three page out and all frames that knew only the first two have aged out. Calling `marks(100, 300)` returns the endpoints but silently drops 200, even though history with a store still reaches that time.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/marks/listed.ts, src/types/mix.ts, src/types/transport.ts
- size: design
- cause: archive keeps only anchor endpoints for a range-listing API
- confidence: sure

## Preparing a paused time can omit the exact numbered frame the caller needs
- where: src/engine/history/paging.ts:228 (prepare)
- scenario: Pause at mix time 100, record several numbered frames there, then resume until they all page out. Use a store that returns the last entry at or before the requested time for each stream, voice and subject, plus the entries after it, as the load contract specifies. Even after `prepare(100)`, projecting or seeking an earlier numbered frame at 100 fails because the store was asked by time and returned only the last frame at 100.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/types/history.ts
- size: design
- cause: time-based load contract cannot retrieve earlier records tied at the requested time
- confidence: sure

## A sleeping motion change appears in a frame before it woke
- where: src/engine/history/then.ts:16 (sampleThen)
- scenario: While a history-enabled mix is held at rate 0, sync an already-settled motion, check that the mix is inert before probing that frame, and call an untimed motion set. That frame's live probe still shows the old value. Sync again while still held to wake the change, and probe it to commit the new value. Projecting the earlier numbered frame then shows the new value because the segment's change still has the earlier frame's early stamp, and its retimed voice time is the same under the hold.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/engine/time/transport/doze.ts, src/values/motion/laws/changes.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: the motion change has a creation stamp but loses its distinct wake frame
- confidence: likely

## Files read
src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts
<!-- done: 8 findings, files read: 5 -->
