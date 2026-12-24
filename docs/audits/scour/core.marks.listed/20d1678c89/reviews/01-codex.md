## A dropped mix can throw for a mark it still has in its stopped snapshot
- where: src/engine/marks/listed.ts:86 (announcements)
- scenario: Announce matching scored beats at 10, 20 and 30, then drop a listening mix while all three are resident. Let the still-running transport compact the middle beat. The dropped mix's stopped clock still has a copy of that beat. Calling its marks(20, 20) now throws HistoryMiss because the shared pager has a gap, even though the stopped clock can answer from its own copy.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: gap check ignores marks resident on the stopped clock
- confidence: sure

## A later announcement can create a false history miss on a dropped mix
- where: src/engine/marks/listed.ts:86 (announcements)
- scenario: Drop a mix with a history store and keep another member running. In a later frame, have the remaining member announce several matching scored beats. Once the middle beat compacts, ask the dropped mix for marks at that timestamp. The query throws HistoryMiss for an announcement the stopped clock never heard. Loading it makes the query return empty because withLoaded checks the announcement sequence.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: gap visibility ignores the stopped clock's sequence
- confidence: sure

## A prepared announcement made after a drop can appear on the stopped mix
- where: src/engine/marks/listed.ts:112 (withLoaded)
- scenario: Drop a mix immediately after a sync. Before the next sync, have another member announce three matching scored beats with explicit timestamps just before the drop. Advance until the middle beat compacts and prepare that history. The stopped mix can now list the middle beat, though it never heard any of the three. All three announcements share the stopped clock's frame number, so the sequence filter admits the archived beat. The debugger listing also uses that filter and can plot it as a passed mark.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: a frame number cannot distinguish announcements on either side of a drop
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/scored.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 4 -->
