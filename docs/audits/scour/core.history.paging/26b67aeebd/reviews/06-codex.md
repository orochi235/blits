## A transient subject-key failure permanently skips a scoped host snapshot in the archive
- where: src/engine/history/host-touches.ts:49 (recordHostTouch)
- scenario: In a stored mix with inputs enabled, touch an object subject whose key callback throws on the next probe, then retry after the callback can return its key. The failed probe already cleared the dirty flag. The retry therefore never fills the archive entry and a read after paging loses the scoped host value that the in-memory read still has.
- evidence: read
- severity: medium
- fix: src/engine/history/host-touches.ts
- size: line
- cause: snapshot committed before key lookup
- confidence: sure

## Disjoint archived mark timestamps make empty windows require preparation
- where: src/engine/history/paging.ts:235 (pageTransport)
- scenario: Announce five same-name, untagged marks on one mix at host times 10, 20, 30, 40 and 50, then advance far enough to page them and retain only the query endpoints. Calling marks(24, 26) without preparation throws HistoryMiss even though no archived mark can fall in the requested window. The gap for the three discarded marks covers every timestamp from 20 through 40.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts, src/engine/history/unpage.ts
- size: design
- cause: disjoint timestamps represented by one enclosing interval
- confidence: sure

## A newly announced past mark gets permanently timed by a newer clock
- where: src/engine/history/paging.ts:191 (pageTransport)
- scenario: Run at rate 1 through host time 100, change to rate 2, and advance until the original clock pages out. Announce a mark with `at: 75`. When that mark pages, the retained rate-2 clock extrapolates back to mix time 50 and the pager saves that as the fixed time. Even a preparation that restores the original clock leaves the mark at 50 for an anchor query. The original clock read 75 at the announced timestamp.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/time/transport/announce.ts
- size: design
- cause: paged mark time computed from a truncated pace log
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 3 findings, files read: 6 -->
