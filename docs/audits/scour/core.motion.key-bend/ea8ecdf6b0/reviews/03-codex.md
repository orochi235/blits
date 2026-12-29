## A paced path loses its overshoot when its first or last span is stationary
- where: src/values/motion/key-path.ts:396 (spotAt)
- scenario: Use pace: 'path' with stops [0, 0], [10, 0], [10, 0] and an easing that reaches 1.2 during playback, such as the linear easing in test/values/motion/key-path.test.ts. The search selects the trailing zero-length span and returns fraction 0, giving [10, 0]. Removing the duplicate gives [12, 0]. The duplicate adds no distance and should preserve the tangent extension. An undershoot likewise disappears with a duplicate at the start.
- scenario: The leading case also breaks speed matching. Capture [0, 0] moving east at one unit per 100 ms. Retarget over 1000 ms with pace: 'path' to a first later stop at [0, 0] and a final stop at [10, 0], with ease: { linear: [0, -0.5, 1] }. The starting slope of -1 puts the first readings before distance zero. pathStart correctly skips the stationary span to compute the tangent extension, but spotAt holds the point there. The bend corrects for backward motion that never happened, doubling the captured speed instead of preserving it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: extrapolation selects a zero-length endpoint span
- confidence: sure

## A path-paced face can turn to a segment the retarget never reached
- where: src/values/motion/key-face.ts:177 (directionAt)
- scenario: Key [0, 0] → [10, 0] → [10, 10] with pace: 'path' and ease: { linear: [0, 0.6] }. Cue from: 'current' at [-90, 0], with zero captured speed, and freeze after. Just before the end, 60% of the rebuilt path is still on the leg into [10, 0], so the face points east. At the held end it points north, because 60% of the authored 20-unit path falls on the second leg. The held face should keep the incoming heading, as it does for a partial easing without a retarget.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held-end heading locates the eased distance on the authored path
- confidence: sure

## A face forgets the incoming direction when its lerp comes to a rest inside a segment
- where: src/values/motion/key-face.ts:177 (directionAt)
- scenario: Key a single northbound segment from [0, 0] to [0, 10] with lerpBy returning [0, 10 * Math.min(2 * u, 1)]. The subject faces north just before halfway, then turns east during the hold. All three local samples are equal and the search skips the already-traveled part of the same segment. The face should keep pointing north while parked.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: stillness fallback searches adjacent segments only
- confidence: sure

## A face points backward at a stationary point on a monotone custom curve
- where: src/values/motion/key-face.ts:268 (lerpWay)
- scenario: Interpolate [0, 0] to [10, 0] with lerpBy returning [5 + 40 * (u - 0.5) ** 3, 0]. This curve always travels east, including on both sides of its momentary stop at u = 0.5. At that phase the one-sided three-point derivative estimate is negative, so the face reads 180 degrees and never tries the sample displacement that correctly points east.
- evidence: read
- severity: low
- fix:
- size: function
- cause: derivative truncation error is treated as movement at a stationary point
- confidence: sure

## A face treats a stock replacement-axis jump as diagonal motion
- where: src/values/motion/key-face.ts:268 (lerpWay)
- scenario: Follow [0, 0] → [10, 10] on a mix channel vec([last<number>(), sum()]). The subject travels north while x jumps at halfway. At u = 0.5 the backward samples straddle the x jump, producing an almost eastward heading, even though no diagonal segment is traveled. This is the same kind of jump that face skips for two authored stops at one phase.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite differences include axes the interpolator marks as discrete
- confidence: sure

## A continuous delayed lerp can be mistaken for a discrete step during a retarget
- where: src/values/motion/key-bend.ts:31 (startDerivative)
- scenario: Retarget a moving scalar with a custom lerp that holds a until u = 0.25, blends continuously to b from 0.25 to 0.5, and holds b afterward. All sampled values are a or b, so startDerivative returns NaN and bendKey skips speed matching. The lerp has a finite departure derivative of zero, and the new voice should depart at the captured speed as it does for a continuous easing with a flat start.
- evidence: read
- severity: low
- fix:
- size: design
- cause: endpoint-only samples cannot distinguish a step from a delayed continuous transition
- confidence: sure

## Files read
src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-path.ts
src/values/motion/key-sample.ts
<!-- done: 6 findings, files read: 4 -->
