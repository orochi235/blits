## Scoped touches keep allocating history frames when rendering stops probing
- where: src/engine/history/host-touches.ts:28 (touchHost)
- scenario: A host with input history enabled keeps syncing and calls `touch('player')` when the player's data changes, including while the player is offscreen and no patch declaring host fields is probed. Each touched frame adds a new map entry. Pruning runs only through the declared-host-field probe path, so the entries accumulate for the entire offscreen interval even after their frames have passed the history horizon.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/history.ts
- size: function
- cause: allocation runs on touch but eviction requires a patch read
- confidence: sure

## Paged history retains every keyed primitive subject even after the host discards its history
- where: src/engine/history/page-records.ts:56 (Keys.key)
- scenario: A long-running mix uses symbol subjects with unique string keys, drops subjects as they leave, and bounds its HistoryStore by deleting expired rows. Each symbol ever paged still occupies the mix's private reverse map. The map keeps growing after those subjects and their archived rows are gone, so bounding the host's history store does not bound this per-subject history bookkeeping.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/types/mix.ts
- size: design
- cause: strong reverse index has no eviction contract
- confidence: sure

## Compacting named-score announcements drops answers to mix-local queries
- where: src/engine/history/paged-marks.ts:31 (endMarks)
- scenario: Three mixes on one transport each announce one `beat` on score `song`, in order and at increasing times. Once the announcements age past memory, the middle mix's only beat is neither endpoint for the score. A voice on that middle mix with `score: 'song'` and an anchor query naming `beat` without a query score stops finding its beat. An explicit score query searches across slots, but an inherited score query also requires the announcing slot to match.
- evidence: read
- severity: medium
- size: function
- cause: compaction groups by global score and omits the local score-and-slot query
- confidence: sure

## Cutting history can leave a mark gap for announcements that no longer exist
- where: src/engine/history/paging.ts:210 (pageTransport)
- scenario: Take a frame at mix time 100, then at mix time 200 announce three beats in order with explicit host timestamps 10, 20 and 30. Advance until the middle beat is compacted. Call `prepare(100)` and `seek(100)`, which cuts all three announcements by sequence. The gap for host time 20 survives because the preparation started at mix time 100, later than the gap's time. A marks range around the former middle beat, translated by the seek's offset, throws HistoryMiss even though the cut removed every mark in that range from both memory and the store.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/marks/listed.ts
- size: design
- cause: gap summary loses the announcement sequence used for branch cuts
- confidence: sure

## Paused frames can disappear before the pager sees them
- where: src/engine/history/paging.ts:169 (pageTransport)
- scenario: With a tape and store and 50 ms of history, sync at 0, pause with rate 0, and keep syncing at 10 ms host intervals for several hundred milliseconds. Record the id of an early paused frame. Once the held-frame batch is old enough, `Frames.push` splices it during the sync. The paging pass only sees the remaining frames and tests the mix-time horizon, which has not moved. Preparing the early frame then succeeds as a load but cannot supply the frame to `project({ frame })` or `seek({ frame })`.
- evidence: read
- severity: high
- fix: src/engine/history/frames.ts, src/engine/time/transport/transport.ts
- size: design
- cause: host-time frame eviction bypasses the archival path
- confidence: sure

## Scoped host snapshots accumulate inside a long pause despite active probing
- where: src/engine/history/host-touches.ts:55 (pruneHostTouches)
- scenario: Sync at 0, then at 100, and hold the mix at 100 with rate 0 and a 50 ms memory window. Keep syncing at new host times, changing a declared host field and touching and probing one subject on each frame. Frame 0 remains the predecessor of the mix-time horizon at 50, while old paused frames are removed from the middle of the frame list. Their host snapshots have time 100 and sequence numbers newer than frame 0, so neither pruning condition can reclaim them during the pause.
- evidence: read
- severity: medium
- size: function
- cause: pruning tests the oldest retained sequence instead of whether a frame was evicted
- confidence: sure

## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts

<!-- done: 6 findings, files read: 4 -->
