## A stopped mix can throw for announcements made after it dropped
- where: src/engine/marks/listed.ts:91 (announcements)
- scenario: Put A and B on a transport with stored history, drop A, and then have B announce several beats on the same named score on later frames. Advance until a middle beat is compacted and query its host-time window on A. The stopped clock still holds B's slot and the gap check throws HistoryMiss, although the stopped clock never heard that beat and would filter out its stored row even if loaded. The same query returned an empty list before paging.
- evidence: read
- severity: medium
- size: line
- cause: gap visibility ignores the stopped clock's frame cutoff
- confidence: sure

## Paging lets a stopped mix hear a same-frame announcement made after its drop
- where: src/engine/marks/listed.ts:113 (withLoaded)
- scenario: On a shared transport with stored history, sync, drop A, then have B announce a beat on a named score without syncing again. Use a host timestamp at or before the drop and place the beat between two matching announcements so it is compacted. Prepare the old range after compaction. A's marks now include B's beat because its frame number equals the stopped clock's frame and B's slot is audible there. A's stopped copy never contained the beat. A watched marks query can show the same imported beat.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: stopped-clock loading uses frame order without ordering calls within a frame
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/scored.ts
src/engine/marks/within.ts

<!-- done: 2 findings, files read: 4 -->
