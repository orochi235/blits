## Paging overwrites earlier subject lives that end in the same frame
- where: src/engine/history/paging.ts:138 (pageOut)
- scenario: With stored history, probe a subject, drop it, probe it again, and drop it again between two syncs. Both leavings have the same subject, voice, and frame. The expiry callback pages them separately, and a store keeping one record per documented key and frame overwrites the first leaving with the second. A read back into the first life then cannot recover the record it actually left with. Adding the order inside data does not distinguish the keys, including in the pending-load merge.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/leave-expiry.ts, src/engine/history/unpage.ts
- size: design
- cause: subject life order is absent from the storage key
- confidence: sure

## Released object subjects leave permanent key tombstones
- where: src/engine/history/paging.ts:75 (Keys)
- scenario: A long-running stored mix uses keyOf to give each transient object subject its own session-unique ID. Drop each object and release the host reference. Finalization removes the weak reference but inserts the ID into collected, which retains every such ID for the mix's lifetime. Memory continues to grow with total historical subjects even if the host bounds the tape and the store keeps the archive off heap.
- evidence: read
- severity: medium
- fix: src/types/history.ts
- size: design
- cause: unbounded tombstone set
- confidence: sure

## A store can satisfy prepare's time contract and omit the requested paused frame
- where: src/engine/history/unpage.ts:103 (preparedFrame)
- scenario: Pause at 100 ms, sync a few times, resume, and let the frames page out. A store implementing the minimum load contract returns the last frame at 100 ms plus strictly later ones. After prepare(100), projecting or seeking an earlier numbered frame at 100 ms still throws and advises preparing the frame's mix time, which the caller already did.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: time-only predecessor lookup for numbered frames
- confidence: sure

## Paging a rebase loses one of its two clocks
- where: src/engine/history/paging.ts:242 (pageTransport)
- scenario: With a tape and store, rebase and sync, then play long enough to page the pace across that rebase. Pace.hold creates a stop clock and a resumed clock with the same frame number and mix time. pageTransport writes both under the same store key. A store keeping one record per key and frame drops the stop clock, and a later restore can read the host interval that was held as though the previous rate had run through it.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/types/history.ts
- size: function
- cause: two pace entries share one persistent key
- confidence: sure

## Restoring a mark lets a seek mutate the store's archived timestamp
- where: src/engine/history/unpage.ts:182 (unpageTransport)
- scenario: Use an in-memory store that returns its saved record objects. Announce a mark for a future host time, play past it until it pages, then prepare and seek back to after the announcement but before the mark's original time. unpageTransport installs the store's Announced object directly. backTo clears its frozen mix time to allow live retiming, also clearing it in the archive. Because the announcement's frame survives store.cut, a later restore can read the archived mark through a different clock instead of using its saved time.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: line
- cause: live announcements alias store payloads
- confidence: sure

## A new subject life's paged send counts can attach to its previous life
- where: src/engine/history/unpage.ts:370 (lives)
- scenario: In a stepped voice whose patch sends events, drop and re-probe a subject during one frame so the new record also sends in that frame. Continue probing until logSend pages that frame's count from the new record. That writer omits lifeOrder, so restoration compares order zero with the earlier leaving's positive order and attaches the count to the record that left. The new record loses its recorded count and a seek can suppress the wrong steps or send events again.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: active send paging omits life order
- confidence: sure

## Old announced marks stay in memory after their last historical query expires
- where: src/engine/history/paging.ts:211 (pageTransport)
- scenario: During one memory window, announce a series of marks with the same name and score on successive frames, each with a host timestamp already older than the window. Paging keeps successive query endpoints because still-retained frames can distinguish past announcements. Stop announcing and continue syncing past that entire window. Even though the intermediate marks can no longer answer a query for a retained frame, pageTransport never reevaluates them because every mark is already paged. Their memory remains occupied until another mark becomes eligible for paging.
- evidence: read
- severity: low
- fix: src/engine/history/paging.ts
- size: function
- cause: endpoint pruning only runs when a new mark pages
- confidence: sure

## An unprepared numbered history request throws the wrong error type
- where: src/engine/history/unpage.ts:110 (preparedFrame)
- scenario: Save an ordinary frame number, advance until it pages, then call project with that frame without preparing it. A caller using the documented HistoryMiss exception to detect when to prepare receives a plain Error and its retry handler is skipped. A time-based project of the same frame throws HistoryMiss.
- evidence: read
- severity: low
- fix: src/engine/history/paging.ts, src/types/history.ts
- size: design
- cause: numbered misses bypass the typed history error
- confidence: sure

## Files read

src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 8 findings, files read: 2 -->

