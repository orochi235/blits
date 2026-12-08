## Frames from an unordered store can become unseekable
- where: src/engine/history/unpage.ts:151 (unpageTransport)
- scenario: A store returns paged frames in descending sequence order, which the load contract allows. The restore prepends them in that order, and the frame index's binary searches can miss an existing frame or pick the wrong time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: transport frames bypass sequence sorting
- confidence: sure

## Records paged during prepare can disappear from the restored interval
- where: src/engine/history/paging.ts:206 (prepare)
- scenario: A store snapshots its results and resolves asynchronously. Start preparing old history, then sync far enough to page another frame before load resolves. The snapshot omits the frame, and page only appends to an already installed cache. The eventual restore lowers the floor across a gap and can seek to the wrong frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: in-flight loads do not receive intervening page writes
- confidence: sure

## A pending prepare can bring discarded history back after a cut
- where: src/engine/history/unpage.ts:117 (cut)
- scenario: An asynchronous store captures the old branch before resolving load. While it is pending, seek back within memory and make a host call that cuts the future. When load resolves, prepare installs the old snapshot, including records past the cut that a subsequent restore can merge into the new branch.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: branch cuts only trim completed loads
- confidence: sure

## Paging drops marks that match a combined name and tag query
- where: src/engine/history/paging.ts:194 (endMarks)
- scenario: On one score, announce five marks in chronological order with (name, tag) pairs (beat, blue), (pulse, red), (beat, red), (beat, blue), and (pulse, red). After all five leave the memory window, a new cue anchored on name beat and tag red has no match. The middle mark is the only match and is an endpoint of neither filter on its own.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoints are indexed separately by name and tag
- confidence: sure

## A recent seek can discard the marks that displaced its valid anchor
- where: src/engine/history/paging.ts:141 (pageTransport)
- scenario: With 150 ms of history, announce beat marks at 550, 580, 610, and 720, and retain a frame at 700. At 800, paging can drop the second and third as interior marks. Seek to 700 and cue against the last beat. The fourth announcement is removed by the rewind, so the anchor resolves to the first beat instead of the third.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: endpoint selection ignores the frame at which each mark was known
- confidence: sure

## A paged frame at the memory floor cannot be loaded by its time
- where: src/engine/history/paging.ts:205 (prepare)
- scenario: With 100 ms of history, pause the clock at mix time 100 for a few frames, resume, and sync to mix time 200. Frame shedding pages earlier frames at 100 while retaining the last one at 100 and setting the floor to 100. Preparing time 100 returns immediately, and seeking a paged frame at that time throws. If an older prepare did load that frame, coverFrame still skips the merge since the frame's time is at the floor.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: the paging boundary is checked by time alone
- confidence: sure

## Paging an announcement freezes its time on later tape replays
- where: src/engine/history/paging.ts:151 (pageTransport)
- scenario: Announce a mark for a future host timestamp, let it pass and page out, then rewind to before the announcement and change the rate while replaying the recorded calls. The tape closes over the original announcement and copies its now-frozen mix time. An anchor uses that old time instead of reading the announced timestamp through the replay's clock.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: paging mutates the announcement captured by the tape
- confidence: sure

## A failed store write permanently drops transport frames
- where: src/engine/history/paging.ts:134 (pageTransport)
- scenario: A store throws on a page write because its storage is temporarily unavailable. Frame shedding has already removed the only in-memory copies. After storage recovers and sync retries, those frames are absent from both memory and the store.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: history is removed before the store accepts it
- confidence: sure

## A seek before the retained store range mutates history before failing
- where: src/engine/history/unpage.ts:25 (cover)
- scenario: A host bounds its store and has deleted every frame through time 100. It prepares time 100, then seeks there. The loader returns the newer records, so cover consumes them and sets the floor to 100 before seek discovers that no frame can land the seek. A second prepare at 100 now skips the load because the failed seek lowered the floor.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: coverage is committed before checking for a landing frame
- confidence: sure

## A mark can be restored twice when it was paged again after prepare
- where: src/engine/history/unpage.ts:153 (unpageTransport)
- scenario: A store returns all records. Restoring an older range brings an interior announcement back, then preparing a still older time loads a copy of that same announcement. A sync pages the interior mark again and appends a second copy to the prepared records. Consuming the preparation restores both copies since deduplication checks only marks already in memory. A subsequent marks query lists the one announcement twice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restored announcement IDs are never added to the deduplication set
- confidence: sure

## Frame preflight accepts impossible frame numbers and defers the error
- where: src/engine/history/unpage.ts:102 (reachable)
- scenario: With a store and a debugger hold active, call seek with frame -1. Frame preflight accepts it because it precedes the first retained frame. The call returns and the queued seek raises an asynchronous error when the hold is released, instead of rejecting the invalid frame at the call site.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame age is treated as proof of reachability
- confidence: sure

## Files read

src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 11 findings, files read: 2 -->
