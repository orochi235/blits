## An end anchor makes a voice with no matching subjects look like it plays
- where: apps/playground/src/blits/clip.ts:101 (enters)
- scenario: On a dot stage, cue a 1000 ms keys voice with target `s => s.col > 10` on a three-column grid and set its end anchor to 500 ms. The target lookup finds no subjects. The mix returns no `shows` and reports the hypothetical `plays` interval. The end-anchor fallback treats that interval as visible, so the score draws a body up to the anchor even though the voice reaches nobody. The clip should remain empty as it does with the same target and no end anchor.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: anchored fallback ignores an empty subject result
- confidence: sure

## A late-opening owner draws a child already faded in
- where: apps/playground/src/blits/clip.ts:304 (clipOf)
- scenario: Cue an owner at 1000 ms with a 500 ms seek and give it a child at local 100 ms with a 1000 ms pass and a 200 ms fade in. The child's start mark is 600 ms, and its visible bar opens at 1000 ms. The clip supplies the earlier mark and nominal fade, so the polygon puts the whole rise before the bar and draws full strength at 1000 ms. The engine starts the child's fade when the owner opens, so the score should draw a rise from 1000 to 1200 ms and preserve the cue mark for links.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: one start serves both cue marks and the visible fade origin
- confidence: sure

## A staggered child loses hit notches between its owner's opening and its first subject
- where: apps/playground/src/blits/clip.ts:320 (clipOf)
- scenario: Cue an owner at 1000 ms with a 500 ms seek. Give it a child at local 100 ms with a 1000 ms pass, a constant 600 ms stagger, and a hit at voice time 500 ms. The child's clock reads 400 ms when the owner opens and the hit books at 1100 ms. The child's first subject shows at 1200 ms, which becomes the clip start. The hit phase still yields 1100 ms, but the tick renderer rejects it because it precedes the bar. The score should show the booked hit, just as it does for a top-level voice whose stagger delays its first subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHits.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: design
- cause: hit visibility starts at subject entry instead of voice clock entry
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 5 -->
