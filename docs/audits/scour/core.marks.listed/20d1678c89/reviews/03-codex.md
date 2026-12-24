## A dropped mix can throw for an archived mark it still holds
- where: src/engine/marks/listed.ts:91 (announcements)
- scenario: On a store-backed transport, announce a series of beats with the same name and score, then drop one mix while a middle beat is still resident. Its stopped clock copies that beat. Keep syncing another mix until the live transport pages the middle beat out. Query the dropped mix over that beat's timestamp without preparing history. The shared pager now reports a gap and the query throws HistoryMiss even though the stopped copy still has the beat.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live pager gaps are applied to the stopped snapshot without checking its contents
- confidence: sure

## Later announcements can create false history gaps for a dropped mix
- where: src/engine/marks/listed.ts:91 (announcements)
- scenario: Drop a mix from a store-backed transport, then use a remaining mix that was present at the drop to announce several beats on one score with explicit host timestamps before the drop. Let a middle beat page out. Query the dropped mix over that timestamp. Its stopped clock never heard the beat, but the gap check accepts its origin slot and throws HistoryMiss when no preparation is loaded. The loaded-record path already excludes announcements made after the stopped clock's sequence.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: gap visibility ignores the stopped clock's sequence
- confidence: sure

## Host-time mark listings predict future voice marks using the clock the drive replaced
- where: src/engine/marks/listed.ts:128 (marksOf)
- scenario: With a history tape, cue a voice to start at mix time 300, sync to mix time 200 at rate 1, then set the mix rate to -1. Ask for marks in the next 200 host milliseconds before syncing again. The voice is still pending and its start is fixed at 300. The listing converts that start using the retained forward pace, which predicts it 100 host milliseconds ahead. The active reverse drive will not reach it, and the watched mix-time query already omits it using the drive-aware crossing.
- evidence: read
- severity: medium
- fix: src/engine/marks/marked.ts
- size: function
- cause: host timestamp lookup bypasses the active drive in both listing paths
- confidence: sure

## A prepared announcement can be plotted against the wrong pace
- where: src/engine/marks/within.ts:36 (marksWithin)
- scenario: With a history store, run at rate 1, switch to rate 2, and let the rate-1 clock page out. Then announce a buffered beat with an explicit timestamp from the rate-1 stretch, using a name and score with other beats so this interior one can be compacted. Paging leaves its mix time unset because the live pace no longer covers its timestamp. Prepare the old stretch and read watched marks. The prepared records can include both the beat and its original pace, but the watch reads the beat through the live pace alone, assigning the wrong mix time and potentially leaving it outside the requested window.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: timestamp conversion ignores prepared pace records
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/scored.ts
src/engine/marks/within.ts

<!-- done: 4 findings, files read: 4 -->
