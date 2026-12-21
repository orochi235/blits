## A pack callback's reused output can replace earlier records in the same write
- where: src/engine/history/pack.ts:113 (packHeld)
- scenario: A stateful patch packs into a reusable plain object such as `scratch.n = state.n; return scratch`. Drop two subjects whose states have different counts, then sync past both leavings. The expiry batch calls pack twice before calling the store, and both PackedRecords reference the same scratch object. Even a store that structured-clones its input saves the second count for both subjects. Each packed record should capture its own count.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: retained pack callback output aliases subsequent callback results
- confidence: sure

## Re-paging a restored send row can append the same life repeatedly
- where: src/engine/history/sent-pages.ts:75 (pageSent)
- scenario: In one frame, probe a stepped subject, drop it, and probe its replacement, as in test/engine/history/unpage-voice.test.ts. Let the first life page while the replacement retains its count for the shared frame. Prepare and seek to a frame just after that drop, then advance until the first life pages again while the replacement still retains the shared frame. The replacement's send log already carries the first life's archived row and pageSent appends it again. Repeating the restore and expiry grows that frame's list of archived lives. Each life should occupy one entry.
- evidence: read
- severity: low
- fix:
- size: function
- cause: append-only staging for a frame and life that may page repeatedly
- confidence: likely

## A store-backed history loses numbered frames from the middle of a long pause
- where: src/engine/history/unpage.ts:124 (preparedFrame), src/engine/history/unpage.ts:213 (unpageTransport)
- scenario: With a 100 ms history store, advance to mix time 50, set rate to zero, then keep syncing at normal animation-frame intervals for over one second. Save a frame number from early in that pause while a frame from before mix time 50 remains in memory. Host-time expiry splices the early paused frames out of the middle of the frame list without offering them to the store. Prepare and seek to the saved frame number and the seek throws. The store contract says these frames are paged when they leave memory. Even when the missing rows are supplied, unpageTransport uses a prefix-only merge and drops rows newer than that still-retained pre-pause frame.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/engine/history/paging.ts, src/engine/time/transport/transport.ts
- size: design
- cause: archive and restore both assume expired frames form a contiguous prefix
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 3 findings, files read: 6 -->
