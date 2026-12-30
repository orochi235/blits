## An unlimited-late booker prevents announcement compaction after it has scanned the marks
- where: src/engine/history/paging.ts:274 (pageTransport)
- scenario: Attach a booker with `late: Infinity` to a clock with a history store and announce the same beat every frame. Even after the booker scans the beats and they age out, every announcement satisfies `a.at >= bookFrom` because `bookFrom` is negative infinity. The clock keeps the full announcement objects and tags and scans the growing list on subsequent paging passes. The unlimited window is supposed to retain old marks for the booker only until it has scanned them.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: unlimited late treated as a permanent retention window
- confidence: sure

## A whole-mix touch can be lost when the next probe had an outstanding scoped touch
- where: src/engine/history/host-touches.ts:75 (recordHostTouch)
- scenario: With input history and a patch reading host.x, probe at x = 1 to establish the mix-wide baseline. In a later frame call touch('a') without probing, set x = 2, call touch() for the whole mix, and probe only 'a'. The old scoped entry remains dirty across the whole-mix touch, so that probe saves 2 only for 'a' and recordHost skips the mix-wide log. A later projection of that frame for another subject falls back to the baseline of 1 even though the last touch applied 2 to the whole mix.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: dirty scoped touches survive a newer whole-mix invalidation
- confidence: sure

## Paging can discard the next beat of a mix whose grid samples behind its transport
- where: src/engine/history/paging.ts:277 (pageTransport)
- scenario: On a transport with 20 ms of memory and a store, give its listener mix a 200 ms grid. Announce beats on one score at 190, 250, and 350, then sync the transport to 380. The listener still samples 200, but transport paging can compact the 250 beat because the endpoint set keeps 190 and 350 and there is no waiting voice yet. Cue a voice on the listener with a start anchor using the score's next beat while it still samples 200. The next eligible beat is 250. The pager has left the anchor with 350.
- evidence: read
- severity: medium
- fix: src/engine/history/paged-marks.ts
- size: design
- cause: compaction retains next candidates for existing anchors only
- confidence: likely

## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 3 findings, files read: 5 -->
