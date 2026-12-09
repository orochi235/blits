## A replacement part can be refused after its arc owner has already been cued
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Sync an owner with a long-running child, turn the owner backward, then cue an arc under it at its current local time. Give the arc an enter spring with a fresh subject, a replaces tag, and a finite explicit duration. The preflight accepts its start at elapsed 0. The actual child cue checks the direction of the arc and its ancestors at that exact boundary, rejects the replacement, and leaves the arc owner cued. The refusal should leave no part of the arc behind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preflight omits the owner-direction check at an exact start
- confidence: sure

## A scheduled early arc fade leaves impossible child marks visible until it starts
- where: src/engine/marks/arcs.ts:172 (partEnd)
- scenario: Cue a 100 ms enter and 300 ms active, then schedule an owner fade at 50 ms over 200 ms. Before 50 ms the active child still lists its 100 ms start because the part layout checks only the active fade. Once the fade begins the enter plays through it, the active part never starts, and that mark disappears. The known fade should already suppress the active child's start.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: child mark bounds ignore the scheduled fade's part layout
- confidence: sure

## Pausing an arc moves its already-reached in mark to the pause time
- where: src/engine/marks/arcs.ts:217 (arcMark)
- scenario: Cue an arc at 0 with a 100 ms enter and 300 ms active, with no owner fade-in. Sync to 150 and set the arc handle's rate to zero. The in mark moves from 100 to 150 because timeAt answers the current clock's anchor for an elapsed value already below that clock. The already completed enter should still report 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reached enter is inverted only on the current clock
- confidence: sure

## An arc run backward through its start can stay live indefinitely
- where: src/engine/marks/arcs.ts:155 (settleArcs)
- scenario: Cue an arc with one 300 ms active part at 0, sync to 100, and write -1 to the arc handle's rate. Sync past 200, when the arc runs back through elapsed zero. The part freezes before its start and is silent under arcShare, but still counts as playing for owner retirement. settleArcs only checks the forward end, so both handles stay live after the arc has left the stage. The reverse crossing should settle them.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: forward-only arc settlement combined with permanently frozen parts
- confidence: sure

## A child can report a scheduled out mark after its owner has already removed it
- where: src/engine/marks/marks.ts:83 (markOf)
- scenario: With history enabled, cue a 500 ms child under a plain owner and schedule the child's fade at 400. At 100, fade out the owner immediately. The child is retired with end at 100, yet marks still reports out at 400 because the scheduled fade wins over doneAt. The pending fade never starts.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scheduled out is accepted without checking actual retirement
- confidence: sure

## A rewind can keep obsolete score index voice lists alive after a branch
- where: src/engine/marks/scored.ts:74 (scoredJoin)
- scenario: Keep a departed record on a score and use an anchor to index that score's newer gone voices. Rewind to before those newer voices were cued and branch without looking up the score again. scoredJoin keeps membership because the departed record still answers. unholdEmpty returns before rebuilding either replaced list, so the index retains the pre-rewind gone array and its voices indefinitely despite the branch discarding them.
- evidence: read
- severity: low
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: score membership reconciliation short-circuits index invalidation
- confidence: sure

## The mark index misses a nested span's descendants when the outer fit retimes it
- where: src/engine/marks/marked.ts:52 (MarkIndex.touch)
- scenario: Reuse the nested pipe fit in test/span.test.ts. In a 500 ms outer span, cue an inner span with faster: 2 and a 600 ms voice inside it. Read marks before cueing the outer span's second child, a 400 ms voice with faster: 2. The fit speeds the inner span up after the read, moving its child's end to 300. The fit touches the inner span and its ancestors, so the index still returns the grandchild's old end. An uncached read sees the fitted time.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: span fits touch the changed owner without invalidating its descendants
- confidence: sure


## An arc cued past its end can retire before it starts
- where: src/engine/marks/arcs.ts:190 (retireArc)
- scenario: With history enabled, cue a 300 ms arc at mix time 100 with seek: 500. Before settlement its predicted end is 100, clamped to its start by arcMark. On settlement, retireArc inverts elapsed 300 on the same clock without the clamp and records end at -100. The retained arc then has end before start even though it did not exist then.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: natural retirement uses an unclamped inverse clock
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 8 findings, files read: 6 -->
