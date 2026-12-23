## Paused frames can disappear before the pager can archive them
- where: src/engine/history/paging.ts:181 (pageTransport)
- scenario: Use store-backed history, set rate to zero, and keep syncing with increasing host timestamps until more than 32 frames at that mix time are older than the history window. Frames.push splices the expired frames before pageTransport asks for outgoing frames. prepare({ frame }) cannot load those frame numbers from the store, although the store-backed history contract says expired frames are paged.
- evidence: read
- severity: high
- fix: src/engine/history/frames.ts, src/engine/time/transport/transport.ts
- size: design
- cause: pause-window eviction bypasses the archive path
- confidence: sure

## Prepared history only expires when another record is written
- where: src/engine/history/paging.ts:153 (page)
- scenario: Prepare an archived range, then leave the mix at rate zero and advance host time by more than the history window without generating archive writes. The prepared records stay strongly held and a past read can still use them. The prepared copy is meant to age out by host time even while mix time stands still.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/time/transport/transport.ts
- size: function
- cause: expiration is checked on writes and prepare but omitted from reads and idle advancement
- confidence: sure

## Archived scheduled marks retain future clock changes in historical projections
- where: src/engine/history/paging.ts:214 (pageTransport)
- scenario: Announce a mark for a future host timestamp, then change the transport rate before that timestamp and play long enough for the mark to page. Prepare and project to a frame before the rate change, using a voice whose anchor queries the mark. The projected clock excludes the later rate change, but markAt returns the archived fixed time computed with that change. Seeking to the same frame explicitly unfreezes future marks, so the anchor can resolve differently in a projection and a seek to the same point.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: historical projection copies fixed mark times without applying the seek's unfreeze rule
- confidence: likely

## A store-backed transport loses announcements when it has no attached mixes
- where: src/engine/history/paging.ts:196 (pageTransport)
- scenario: Create a transport with a history store, announce a scored mark on it, and sync past the history window before attaching any mix. The sync calls landAnnounced before pageTransport because there are no members. That removes the mark, so the pager never writes it and a later prepared transport marks query cannot recover it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: line
- cause: destructive announcement pruning runs before store-backed paging
- confidence: sure

## Sparse archived marks make unrelated time ranges require preparation
- where: src/engine/history/paging.ts:239 (pageTransport)
- scenario: Announce the same scored mark at host times 10, 20, 10000, and 10010, and play past the history window so the two inner marks page out while the endpoints stay. A marks query restricted to host times 100 through 200 throws HistoryMiss because the pager treats the entire interval from 20 through 10000 as containing missing marks. The query should return an empty list.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts
- size: design
- cause: disjoint evicted timestamps collapse into one interval
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 5 findings, files read: 6 -->
