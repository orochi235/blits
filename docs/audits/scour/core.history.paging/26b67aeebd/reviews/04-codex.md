## Paging drops the middle announcement a pending voice can still resolve as next
- where: src/engine/history/paged-marks.ts:20 (endMarks)
- scenario: Announce three matching marks in order at mix times 10, 20 and 30 on a score, then play until all are outside the history window. An in-memory pending voice resolving a next query with its start between 10 and 20 uses that start as the lower bound in resolve.ts. With all announcements present it picks 20. Paging retains only 10 and 30, so the same lookup picks 30.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/time/resolve.ts
- size: design
- cause: pruning to extrema does not preserve a successor query
- confidence: likely

## An unread preparation can survive indefinitely after its host-time expiry
- where: src/engine/history/paging.ts:150 (page)
- scenario: Prepare an archived frame, pause a mix with rate 0, and keep syncing without changing any controls or adding late marks. At constant mix time, pageTransport has no outgoing old-by-mix-time rows. Even after more than history.ms of host time, the preparation remains resident and a project can use it. The expiry check runs only on a page write or when replacing the preparation.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: expiry tied to archive writes
- confidence: sure

## Disjoint archived mark timestamps create false history misses between them
- where: src/engine/history/paging.ts:234 (pageTransport)
- scenario: In the paging-recovery test's pattern, announce matching beats at 10, 20, 60 and 100, then let them age out. The endpoints at 10 and 100 remain live, and 20 and 60 are compacted. A call to marks(30, 50) throws HistoryMiss even though there is no missing mark in that interval. The compacted gap spans 20 through 60 and the consumer treats every overlapping query as missing.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts, src/engine/history/unpage.ts
- size: design
- cause: disjoint timestamps collapsed into a single interval
- confidence: sure

## A mix-wide touch erases scoped host values already used in that frame
- where: src/engine/history/host-touches.ts:25 (touchHost)
- scenario: In the paging-recovery fixed-step host-input case, take the frame baseline with host.x = 0, then set x = 1, touch('player'), and probe the player so a step uses 1. Set x back to 0, call touch() and probe again in the same frame. The mix-wide flag makes recordHost delete the scoped frame. The global fields once again match the baseline, so the later historical assessment can say exact even though a step used the intermediate host value.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts
- size: design
- cause: invalidation deletes observed values along with stale overrides
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 4 findings, files read: 6 -->
