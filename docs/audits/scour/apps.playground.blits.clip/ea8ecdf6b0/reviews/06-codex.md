## An enclosing cut can turn a subgroup’s interrupted fade into a rise to full weight
- where: apps/playground/src/blits/scoreHeaders.ts:68 (headerOf)
- scenario: An inner group starts at 0, fades in over 1000 ms, and begins its 400 ms fade out at 200 ms while its outer group cuts it at 400 ms with no fade. The inner group reaches only 20% weight at 200 ms before falling. The header shortens its rise to 200 ms when it computes the fade peak, then discards the peak and outbound fade when it applies the outer cut. The header reaches full height at 200 ms and stays there up to the cut.
- evidence: read
- severity: medium
- size: function
- cause: Parent cut replaces the child’s fade after truncating its rise.
- confidence: sure

## A staggered clip’s resize stops use the wrong origin when a longer loop brings in an earlier subject
- where: apps/playground/src/blits/clip.ts:198 (stopsOf)
- scenario: Cue a 100 ms patch at 0 with one pass, seek 250, freeze after, and stagger two subjects by 0 and 400 ms. The first subject’s passes are already over and the second has a body from 150 to 250. With three passes the first subject plays at 0 and the second ends at 450. The stop is stored as 4.5 passes from the candidate’s entry at 0, but the drag control measures it from the current body start at 150, offering that edit at 600. Releasing snaps the edge back to 450.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: Candidate pass counts omit their candidate entry times.
- confidence: likely

## A reverse-owned clip drops hits that precede its first staggered subject
- where: apps/playground/src/blits/clip.ts:327 (clipOf)
- scenario: Set a group to rate -1 and seek 1000 ms, then give its child start 500, rate -1, seek 100, a 1000 ms patch, and a hit at elapsed 50. The two rates make the child’s clock run forward, reaching elapsed 0 at score time 400 and booking the hit at 450. Add a constant 75 ms stagger. The first subject now enters at 475, but the hit clock has not moved. The clip uses 475 as its entry and the notch renderer drops the hit at 450.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHits.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/index.ts
- size: function
- cause: The notch cutoff uses the first subject’s entry instead of the voice clock’s opening.
- confidence: sure

## A subgroup whose owner starts late draws its fade as already finished on entry
- where: apps/playground/src/blits/scoreHeaders.ts:53 (headerOf)
- scenario: An outer group opens at score time 1000 with seek 500. Its inner group is cued at owner time 100 with a 200 ms fade in, and holds a child that plays beyond score time 1200. The subgroup’s cue mark projects back to 600, but the engine starts the subgroup’s envelope at 1000 and reaches full weight at 1200. The header enters at 1000 and supplies the earlier cue to the geometry as its fade origin, so its bar opens at full height.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: function
- cause: The header uses the projected cue mark as the fade origin.
- confidence: sure

## Files read
apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 4 findings, files read: 4 -->
