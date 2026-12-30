## The beat presets can select a voice instead of an authored beat
- where: apps/playground/src/blits/anchor.ts:273 (PLACEMENTS)
- scenario: Add an unscored announcement named beat at 300 ms and an unscored voice named beat starting at 900 ms. On a third top-level voice, choose “start with the mark ‘beat’”. The preset is enabled and inserts a bare name, which resolves to the later-cued voice at 900 ms. The preset should select the authored mark at 300 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx, apps/playground/src/blits/pickQuery.ts
- size: function
- cause: preset checks announcement scope without selecting the announcement
- confidence: sure

## An unrelated synthetic announcement can hide a placement cycle
- where: apps/playground/src/blits/anchorFaults.ts:86 (awaited)
- scenario: Cue x tagged lead, then y whose start waits on the first lead, then z whose start waits on an announcement named beat tagged lead. With no authored announcements, edit x to start with y. The checker invents a beat/lead announcement for z before any cues, so y's first-lead query picks that announcement and the checker accepts the edit. In the actual build y's first lead is x, and the x/y cycle prevents y from cueing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: speculative announcements are visible to unrelated anchors
- confidence: sure

## The checker stops looking for deferred end marks once every start is placed
- where: apps/playground/src/blits/anchorFaults.ts:67 (marksIn)
- scenario: A looping voice A ends at the earlier of a stop voice's start at 500 ms and another forever-looping voice's end. A second looping voice B ends after A. At time zero the unresolved loop end can still beat 500 ms, so the engine places A's end only as it plays forward. All starts are known at zero, so the checker never sees that A can give B an end. Clearing A's end anchor is accepted even though it makes B loop forever.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: progression is gated only on missing starts
- confidence: likely

## The wire picker misses time-extreme queries narrowed by a tag
- where: apps/playground/src/blits/pickQuery.ts:24 (queriesFor)
- scenario: Author six beat announcements in this order at 50, 300, 100, 500, 400 and 600 ms. Tag the 300, 100 and 500 ms occurrences accent. With no same-named voice, drag the 100 ms announcement to a voice's start. It is neither first nor last in either candidate set and is not earliest overall, so the wire is declined. A query with name beat, tag accent and resolver earliest selects it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: time resolvers are generated only for untagged queries
- confidence: sure

## Files read
apps/playground/src/blits/anchor.ts
apps/playground/src/blits/anchorFaults.ts
apps/playground/src/blits/pickQuery.ts
apps/playground/src/blits/wire.ts

<!-- done: 4 findings, files read: 4 -->
