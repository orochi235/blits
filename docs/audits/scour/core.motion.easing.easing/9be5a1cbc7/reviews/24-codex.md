## A linear tween can still report motion after reaching its duration
- where: src/values/motion/easing/easing.ts:437 (linearCurve)
- scenario: Tween a value from 0 to 100 in 1000 ms using `{ linear: [0, [1, 1.2], [1, 1.4]] }`. At 1000 ms the tween evaluator forces the goal, but the easing records 1.2 as its landing threshold. The landing check reports that the tween is still moving and gives 200 ms left even though the goal holds from 1000 ms onward.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: plateau threshold can exceed the tween's end
- confidence: sure

## A clamped owner clock reports motion while its children are held
- where: src/values/motion/easing/remap.ts:149 (childSpeed)
- scenario: Give an owner a 1000 ms window from 0 to 1000 with `{ linear: [[-5e-10, 0], [0, 0.5], 1] }`. The endpoint tolerance accepts the curve, and `childTime` holds the children at 0 for the first 500 ms. At 250 ms, `childSpeed` returns a positive speed and `childStands` returns false, so the owner's heading treats the children as advancing during the hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: speed differentiates the unclamped curve
- confidence: sure

## A hidden linear stop delays detection of a final hold
- where: src/values/motion/easing/easing.ts:435 (linearCurve)
- scenario: Tween with `{ linear: [0, [1, 0.25], [1, 0.5], [0, 0.5], [1, 0.5], 1] }`. The middle stop at 0.5 is never played, so the tween reaches and holds its goal at 25% progress. The backward scan stops at that hidden output and reports that the tween keeps moving until 50%.
- evidence: read
- severity: low
- fix:
- size: function
- cause: plateau scan includes hidden stops at the same input
- confidence: sure

## Backward remap velocity reads the wrong source time at a function easing's jump
- where: src/values/motion/easing/easing.ts:190 (valueBelow)
- scenario: Remap a patch from source phase 0 to 1 with `u => u < 0.5 ? u / 2 : (u + 1) / 2`. The patch outputs phase squared, with velocity proportional to phase. At the midpoint while running backward, the pose reads phase 0.75 and the velocity should use the departing side at 0.25. The function fallback returns 0.75 to the velocity evaluator, making the reported speed three times the departing speed. An equivalent packed linear easing supplies the correct departing phase.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: left-side value lookup handles packed jumps only
- confidence: sure

## A cosine ease is mistaken for an owner clock held at its start
- where: src/values/motion/easing/easing.ts:224 (slopeAt)
- scenario: Give an owner a 1000 ms remap with the easing `u => (1 - Math.cos(Math.PI * u)) / 2`. At the start, the only sample used to distinguish a resting point from a flat stretch is at progress 1e-10, where the cosine rounds to 1. The slope returns exactly zero and the owner reports that its children stand still, even though this easing has no initial hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: near-start sample loses the whole rise to cancellation
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 5 findings, files read: 4 -->
