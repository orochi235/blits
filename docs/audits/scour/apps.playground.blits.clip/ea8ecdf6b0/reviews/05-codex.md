## A group header extends an anchored end when the engine shortens its fade
- where: apps/playground/src/blits/scoreHeaders.ts:22 (endOf)
- scenario: Give an owner an end at 300 ms, a 500 ms outgoing fade, and a looping child. Placement clamps the out mark to the start at 0 and shortens the fade to 300 ms. The header reconstructs the end as 500 ms from the authored fade, so the group and child cut can extend 200 ms past the placed end.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: reconstructs an anchored end using the unshortened fade
- confidence: sure

## A nested group can show a full-weight bar when its actual fade-in has just started
- where: apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)
- scenario: Use the late-opening setup from score-placed.test.ts, with an outer owner starting at 1000 ms and seeking to 500 ms. Put a subgroup at local 100 ms with a 200 ms fade-in and a looping child. The subgroup's cue mark is 600 ms and it opens at 1000 ms. The header measures the fade from the cue mark, so the visible bar opens at full height. The engine's owner envelope starts its fade at 1000 ms and reaches full weight at 1200 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: fade origin follows the cue mark instead of the opening
- confidence: sure

## A hard ancestor cut erases the part of a subgroup's fade that played before it
- where: apps/playground/src/blits/scoreHeaders.ts:66 (headerOf)
- scenario: Give an outer owner a hard end at 600 ms. Give its subgroup an out at 400 ms and a 400 ms fade, with a looping voice inside it. The subgroup is already halfway through its fade when the outer owner cuts it. The header reconstructs the subgroup's end as 800 ms, clamps it back to 600 ms, and deletes its fade because the outer owner has none. The score therefore shows a flat bar through the 400–600 ms interval where the subgroup is fading.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: a cut replaces the subgroup's own envelope
- confidence: sure

## A stagger hides early hit ticks when two reversed clocks make a voice run forward
- where: apps/playground/src/blits/clip.ts:327 (clipOf)
- scenario: In the double-negative-rate case in score-placed.test.ts, the 400 ms voice reaches elapsed 0 at score 500 ms and its hit at elapsed 50 lands at 550 ms. Add a constant 100 ms stagger. The voice clock still crosses the hit at 550 ms, but the clip moves both its start and its entry to the first subject's entry at 600 ms. The tick renderer drops 550 ms as before entry. As with a forward owner, the hit belongs on the voice's clock before its delayed subjects start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse-owner entry uses the first subject's visible time as the voice's tick boundary
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 4 findings, files read: 4 -->
