## A joined end anchor is treated as moving even while a fixed branch controls it
- where: apps/playground/src/blits/score.ts:107 (endMoves)
- scenario: Give a long voice A an end anchor using all of B's end and C's end. B starts with A and ends at 400 ms, while independent C ends at 600 ms. Drag A 100 ms later. The score previews the cut moving from 600 to 700 ms because waitsOnSelf finds the branch through B, but blits still cuts A at 600 ms because C remains the latest end.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: anchor dependency treated as control of the resolved time
- confidence: sure

## A group can be linked to a child that needs the group to start first
- where: apps/playground/src/blits/score.ts:178 (linkedAnchor)
- scenario: Give group G and its ordinary child V the same explicit score name. Drag G's start onto V's start. itemQueryFor can qualify the cross-owner target with that score, and the cycle check sees no authored start anchor on V. The edit is accepted, but V's projected start requires G's clock and G now waits for V. The group and child stay pending instead of rejecting the link.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle checks omit the owner clock dependency
- confidence: sure

## Returning a fade-in drag to its starting position can rewrite the fade
- where: apps/playground/src/blits/score.ts:139 (edited)
- scenario: Give a voice a 1000 ms linear fade-in and anchor its 400 ms fade-out to begin at 400 ms. Its clip shows a 400 ms rise to 0.4. Drag the fade-in handle away and back before releasing. The gesture submits the displayed 400 ms, and edited replaces the authored 1000 ms with 400 ms. The voice now reaches full weight at the turn even though the drag ended where it began.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: line
- cause: zero-displacement drag submits a displayed duration as an authored duration
- confidence: sure

## An enclosing cut erases a subgroup's earlier fade reversal
- where: apps/playground/src/blits/scoreHeaders.ts:58 (headerOf)
- scenario: Give an inner owner a 1000 ms linear fade-in and a 400 ms fade-out anchored to start at 400 ms. Give its outer owner an end at 600 ms with no fade and keep a member playing through the cut. The inner group turns at 40% weight, then fades until the outer cut. Its header truncates fadeIn to 400 ms, then loses fadePeak and the fade-out when the outer end wins. The bar rises to full height and stays there until the cut.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: enclosing cut replaces fade geometry after truncating the rise
- confidence: sure

## Files read

apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 4 findings, files read: 4 -->
