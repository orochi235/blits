## Scoped host records lose their object identity when collection precedes paging
- where: src/engine/history/host-touches.ts:58 (pruneHostTouches)
- scenario: In a store-backed mix with input history, touch and probe a scene object keyed by its string ID. Release the object and let finalization run before the frame leaves memory. The touch frame still holds the key and snapshot, but pageOut now sees no weak reference and writes the record as a primitive subject. A later prepare and seek restores the snapshot into a strong store under the string ID instead of skipping the collected subject.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: subject kind inferred at eviction instead of capture
- confidence: sure

## Paged primitive subject keys can accumulate for the life of the mix
- where: src/engine/history/page-records.ts:56 (Keys.key)
- scenario: Use a long-lived stored mix with a stream of unique Symbol subjects mapped to unique string IDs, then drop each subject and let a bounded history store discard old pages. Keys.primitives keeps every symbol and ID even after the host, live state and archive release them.
- evidence: read
- severity: low
- size: design
- cause: permanent key-to-primitive reverse map
- confidence: sure

## Scoped touch history grows throughout a pause even after its frames expire
- where: src/engine/history/host-touches.ts:55 (pruneHostTouches)
- scenario: Sync at two different mix times less than history.ms apart, pause with rate 0 at the second time, then sync, touch one subject, and probe it on each host frame. Frames expires entries from the paused run while still retaining the earlier frame at a different mix time. Neither pruning comparison matches the expired touch frames, so the map keeps their snapshots for the entire pause and scans the growing map on each probe.
- evidence: read
- severity: medium
- size: function
- cause: expiration checks only mix time and the first overall frame
- confidence: sure

## Mark compaction drops the only match for a score query confined to one mix
- where: src/engine/history/paged-marks.ts:31 (endMarks)
- scenario: On a shared transport, mix B announces two beat marks on score song, one before and one after mix A announces its own beat on song. Give all three the same tags and let them age beyond memory. Only B's marks are endpoints of the shared score. A voice on song in mix A using an anchor query for beat without an explicit score hears only A's announcements, so after paging it stops finding the beat it would resolve with the full history.
- evidence: read
- severity: medium
- size: function
- cause: named score summaries omit per-slot query scope
- confidence: sure

## Paging announcements can make an ordinary sync throw from a live booker
- where: src/engine/history/paging.ts:205 (pageTransport)
- scenario: Use a store with history.ms of 100 and a booker with late of 500. Announce three successive occurrences of the same mark on one score and leave enough time for their announcing frames to expire. When the middle mark leaves the retained endpoints, paging records a gap while that mark is still inside the booker's 500 ms search window. The same sync calls the booker, whose mark listing now throws HistoryMiss instead of completing its live pass.
- evidence: read
- severity: high
- fix: src/engine/marks/listed.ts
- size: design
- cause: eviction ignores the live booking window
- confidence: sure


## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts

<!-- done: 5 findings, files read: 4 -->
