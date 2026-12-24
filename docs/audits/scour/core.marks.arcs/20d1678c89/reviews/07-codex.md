## Reversing a live arc cannot recover a part retired on the forward leg
- where: src/engine/marks/arcs.ts:200 (settleArcs)
- scenario: In a mix without history, play a 100 ms enter and a 300 ms active to 150 ms with no blend, set the arc handle's rate to -1, then advance 75 ms. The enter child has already been retired, so at arc time 75 ms the active is silent and there is no enter pose. Changing the rate is the documented way to reverse an arc.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retiring parts on forward boundary crossings
- confidence: sure

## A backdated fade selects an enter part that has already left
- where: src/engine/marks/arcs.ts:66 (arcFadePart)
- scenario: In a mix without history, sync an arc with a 100 ms enter and an open active to 200 ms, then fade it with { at: 50, over: 400 }. At constant rate both elapsed calculations classify time 50 as enter, even though the enter was retired. The fade gives all part share to the missing enter and silences the active instantly instead of fading the available pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback reclassifies the same past instant
- confidence: sure

## Reversing an arc hides custom marks already reached by its children
- where: src/engine/marks/marks.ts:239 (insideOf)
- scenario: With history enabled, start an arc whose active voice has a custom mark at 50 ms in a 300 ms pass. Sync to 100 ms, reverse the arc, then sync to 110 ms. The same marks query that listed the mark at 50 ms now omits it, even though that forward crossing remains in the run and the child is still playing at 90 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current direction gates already reached marks
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 3 findings, files read: 3 -->
