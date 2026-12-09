## Paging two leavings of one subject in a frame overwrites the first life
- where: src/engine/history/paging.ts:138 (pageOut)
- scenario: Probe a stateful subject in one frame. In the next frame, drop it, probe it again, then drop it again before syncing. After both leavings expire, the store gets two `left` records with the same mix, voice, subject and frame. A store keeping one record per documented key replaces the first leaving with the second. A projection to the earlier frame loses the original subject record and can rebuild from the wrong life instead.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/history/unpage.ts, src/types/history.ts
- size: design
- cause: life order is payload only and cannot distinguish records at the store boundary
- confidence: sure

## Paged step counts from a new subject life can be restored into its previous life
- where: src/engine/history/unpage.ts:371 (lives)
- scenario: Drop and re-probe a subject of a stateful patch that sends step events within one frame. Let later steps of the new life evict its first counts while the old leaving is archived. Normal send-log eviction writes the counts without the held record's life order. Restoration sees order zero, attaches those counts to the old leaving, and the new life loses its original send history for that frame.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: send-log paging omits the life order used to route same-frame records
- confidence: sure

## Collected object subjects leave a permanent in-memory set of keys
- where: src/engine/history/paging.ts:77 (Keys)
- scenario: A store-backed mix continually probes and drops short-lived objects with unique string IDs returned by `keyOf`. After each object is collected, finalization removes its weak reference but keeps its ID in `collected`. Expiration and store cuts never release these IDs, so memory grows with the number of objects ever seen even when the host bounds the store.
- evidence: read
- severity: medium
- size: design
- cause: unbounded strong tombstones for collected subjects
- confidence: sure

## A conforming store can omit the paused frame prepare is supposed to load
- where: src/engine/history/unpage.ts:103 (preparedFrame)
- scenario: Pause at mix time 100, sync twice during the pause, then resume and advance until both paused frames are paged. Call `prepare(100)` to seek to the earlier paused frame. A store following `HistoryStore.load` by returning the latest frame at or before 100 and all frames after 100 returns only the later paused frame at 100. The numbered seek tells the caller to prepare again, but the same call cannot recover that frame.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/types/history.ts, src/types/mix.ts
- size: design
- cause: time-only predecessor load contract does not cover earlier frames tied at the target time
- confidence: sure

## Paging removes middle announcements from marks queries
- where: src/engine/history/paging.ts:235 (pageTransport)
- scenario: Announce three beats with the same name and tags on one score, then sync until all three are past memory's reach and the store has received them. Query `marks(from, to)` with a host-time range enclosing all three. The pager keeps only the first and last of those equally scoped marks and the listing silently omits the middle announcement, even though the API promises every announced mark in that range.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/types/mix.ts, src/types/transport.ts
- size: design
- cause: endpoint retention for anchors is also used as the source for range enumeration
- confidence: sure

## Restored announcements share mutable objects with the history store
- where: src/engine/history/unpage.ts:182 (unpageTransport)
- scenario: A store keeps the immutable plain-data snapshots it receives, freezes their payloads, and returns those same snapshots on load. Announce several future beats early, advance until a middle beat has been paged and removed from memory, then prepare and seek back to a time after the announcement call but before that beat. The restored mark is the store's frozen object. The seek tries to clear its cached mix time when restoring the clock and throws after restoration has begun. With a mutable in-memory store, the same write mutates the archived snapshot.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: line
- cause: archived mark payload reused as the live mutable mark
- confidence: sure

## Files read
src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 6 findings, files read: 2 -->
