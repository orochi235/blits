## A stagger can hide a booked hit when a reverse owner sets the clip start
- where: apps/playground/src/blits/scoreHits.ts:17 (hitsOn)
- scenario: A reverse owner starts at score 0 with seek 1000 and rate -1. Its child has start 100, rate -1, one 400 ms pass, a hit at 50, and a constant 100 ms stagger. The child clock crosses 0 at score 500 and books the hit at 550. The stagger moves its first visible frame and clip start to 600. hitsOn correctly computes a negative tickStart, but the tick data has no independent lower bound, so tickTimes drops the notch at 550. A staggered voice's hit should still appear at its undelayed voice time.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: design
- cause: clip entry used as the hit display boundary
- confidence: sure

## A child’s score bar spends its fade-in before its owner opens
- where: apps/playground/src/blits/clip.ts:306 (clipOf)
- scenario: Use a forward owner starting at score 1000 with seek 500, and a child starting at owner time 100 with a 1000 ms pass and a 200 ms fade-in. The child’s start mark is at 600 and its first visible frame is at 1000. The engine starts the child’s fade at 1000, as required by the owner-opening behavior in docs/decisions.md. clipOf supplies the earlier start mark and the authored fade duration to the renderer, which calculates the rise from 600 and draws the child fully risen at 1000.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/clip-edit.ts
- size: design
- cause: cue mark doubles as fade origin
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 2 findings, files read: 5 -->
