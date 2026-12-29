## An unlimited-late booker keeps scanned announcements resident indefinitely
- where: src/engine/history/paging.ts:271 (pageTransport)
- scenario: Use a history store and a booker configured with late: Infinity. Keep announcing the same named mark as the booker scans and playback advances beyond the memory window. The pager subtracts Infinity from host time and keeps every announcement, including those already scanned and no longer needed by an anchor. The booking policy in docs/decisions.md releases scanned marks once their other retention requirements end.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: infinite scan window treated as a finite retention window
- confidence: sure

## Scoped host fields are evicted while projections still use their frame
- where: src/engine/history/host-touches.ts:121 (pruneHostTouches)
- scenario: With a store and a 100 ms memory window, sync at 0, 100, 200 and 250. Record a baseline host field of 0, then touch and probe one subject with that field set to 1 at frame time 100. At 250 the memory boundary is 150 and the transport retains frame 100 as the seed for times before frame 200. The touch is already paged because its timestamp is below 150. A project at 160 selects frame 100 but reads the mix-wide baseline of 0 instead of the subject's recorded 1. Calling prepare(160) does not fix it because this time is still resident.
- evidence: read
- severity: medium
- size: function
- cause: scoped eviction uses the time boundary without preserving its retained seed frame
- confidence: sure

## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts
<!-- done: 2 findings, files read: 5 -->
