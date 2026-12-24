## A dropped mix reports missing history for announcements made after it stopped
- where: src/engine/marks/listed.ts:93 (announcements)
- scenario: Keep two mixes on a paged transport, drop one, then have the remaining mix announce three marks under the same name on a shared score. Advance until the middle announcement is compacted. Query the dropped mix over that announcement's timestamp without preparing history. The gap check throws HistoryMiss even though the stopped mix could never see that mark and should return an empty list for that window.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts
- size: line
- cause: gap scan ignores the stopped clock's sequence cutoff
- confidence: sure

## A dropped mix can demand preparation for a mark in its stopped snapshot
- where: src/engine/marks/listed.ts:101 (announcements)
- scenario: Announce three marks with the same name on a shared score, let their timestamps pass, and drop a listening mix while all three are resident. Its stopped clock copies the announcements. Continue syncing the transport until it compacts the middle mark, then query the dropped mix at that mark's timestamp. The live transport's gap now makes the query throw HistoryMiss even though the dropped mix still holds the announcement it needs.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/engine/history/paging.ts
- size: function
- cause: shared gaps have no announcement identity to check against the snapshot
- confidence: sure

## Prepared records can add announcements made after a same-frame drop
- where: src/engine/marks/listed.ts:113 (withLoaded)
- scenario: Sync a paged transport, drop a listening mix, and then announce three marks under the same name on a shared score from a remaining mix before the next sync. Give those marks timestamps at or before the drop so they fall in the stopped mix's readable past. Advance until the middle mark is compacted and prepare its history. A marks query of the stopped mix can now return the middle mark. The host calls shared a frame sequence, but the stopped copy's next announcement ID already records the ordering boundary.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts
- size: line
- cause: stopped-clock filtering uses frame sequence alone
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/scored.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 4 -->
