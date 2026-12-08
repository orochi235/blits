## Paging loses the winner of an anchor that filters by both name and tag
- where: src/engine/history/paging.ts:194 (endMarks)
- scenario: Announce five marks at increasing times on one score: untagged "hit", "other" tagged "blue", "hit" tagged "blue", untagged "hit", and "other" tagged "blue". After all five page out, an anchor with both name "hit" and tag "blue" can no longer resolve its only match, even though that anchor can resolve without paging.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoints indexed by individual filters only
- confidence: sure

## A paged frame at the memory boundary cannot be prepared by its mix time
- where: src/engine/history/unpage.ts:42 (coverFrame)
- scenario: Pause at mix time 100 for several frames, resume, and sync until the history cutoff is exactly 100. Paging keeps the last frame at 100 and stores the earlier frames at 100. The floor is now 100, so prepare(100) skips the load. Even if prepare(99) loads the earlier frame, coverFrame calls cover(100), which skips restoring it because time 100 is reachable. A frame seek or projection therefore fails with a store that has the requested frame.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: mix-time coverage used for exact-frame coverage
- confidence: sure

## Unordered store results corrupt the restored frame index
- where: src/engine/history/unpage.ts:151 (unpageTransport)
- scenario: Implement load(t) by returning all saved frames in descending sequence order, which satisfies the store contract. A successful prepare and restore then prepends those frames in descending order to the ascending in-memory frames. Numbered and timestamp lookups binary-search this unsorted array, so an existing paged frame can be reported missing or a timestamp seek can pick the wrong frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame restore assumes store order
- confidence: sure

## A delayed prepare can resurrect frames from a discarded future
- where: src/engine/history/paging.ts:206 (prepare)
- scenario: Start a load from an asynchronous store that snapshots its records at request time. Seek back within memory and play a new future before that load resolves. The seek cuts the store, but the delayed load installs its snapshot anyway, including frames and controls from after the cut. A later seek or projection past memory can merge those discarded records into the new run.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: pending loads survive a history cut
- confidence: sure

## Records paged while a prepare is pending can disappear from the restored timeline
- where: src/engine/history/paging.ts:117 (page)
- scenario: With a 50 ms history window, begin prepare(100) at mix time 300 using a store that snapshots its records before awaiting I/O. Sync through 400 before the load resolves. Frames near 300 leave memory during the load and were absent from its snapshot. When it resolves, projecting 300 can use a much earlier frame. The restore also sets the floor to 100, so preparing the missing time again skips the load.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: page-out updates only completed loads
- confidence: sure

## A backdated announcement can evict the mark that should answer an earlier projection
- where: src/engine/history/paging.ts:141 (pageTransport)
- scenario: Announce two marks of the same name at mix times 0 and 10. At mix time 100 announce a third with the same name and an explicit timestamp of 20, then sync to 101. With 50 ms of history, paging keeps only the first and third marks. Projecting time 60 requires no load and correctly excludes the third mark because it had not been announced. A last-announced anchor evaluated there now resolves to the first mark instead of the second.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: endpoint compaction ignores when announcements became visible
- confidence: sure

## Paging a frame's send count erases its rebuild marker
- where: src/engine/history/paging.ts:100 (pageOut)
- scenario: A stepped patch rebuilds and then sends in the same frame. Its in-memory send log deliberately retains a zero rebuild marker followed by the positive count, so a seek from an older snapshot remembers both. Paging keeps only the positive entry for that frame, and unlog also collapses same-frame entries. A seek after the paged rebuild can therefore restore the count but miss the rebuild.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/unpage.ts
- size: design
- cause: collapsing entries that encode different events
- confidence: sure

## A time-based store can satisfy its load contract and omit the paused frame requested by number
- where: src/engine/history/unpage.ts:38 (coverFrame)
- scenario: Pause at mix time 100 for several frames, resume and advance until all of those frames are paged. A store that returns the latest frame at or before 100 and every frame after 100 meets the documented load contract. After prepare(100), requesting an earlier frame at 100 still throws and tells the caller to prepare its mix time. The request to prepare that same time cannot tell the store to return the earlier frame.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: one timestamp predecessor cannot identify an exact frame
- confidence: sure

## A drop and reprobe in one frame restores the new snapshot to the dropped record
- where: src/engine/history/unpage.ts:326 (lives)
- scenario: Keep a stateful voice over all subjects. After probing a subject in earlier frames, sync, drop it before the first probe of that frame, then probe it again without syncing. The drop records the old life and the probe snapshots the new life at the same sequence. Once that snapshot is paged, restoration gives it to the old life because its sequence equals the leaving's. A projection of the drop frame uses the new life but has lost its snapshot, so a patch whose result depends on actual step sizes can give a different result.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/types/history.ts
- size: design
- cause: frame number alone cannot distinguish same-frame subject lives
- confidence: likely

## Files read
src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 9 findings, files read: 2 -->
