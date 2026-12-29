## Whole-path easing loses its overshoot next to a repeated endpoint
- where: src/values/motion/key-path.ts:396 (spotAt)
- scenario: Use `pace: 'path'` and `ease: 'easeOutBack'` for positions [0, 0], [10, 0], [10, 0] at phases 0, 0.5, and 1. As soon as the eased distance exceeds 10, the search selects the final span, whose length is zero, and returns fraction 0. The position snaps to [10, 0] instead of continuing past it along the final moving span. The same loss occurs for an undershoot with repeated starting positions.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: out-of-range distances select zero-length boundary spans
- confidence: sure

## A custom lerp's dwell can erase a heading already earned in the same segment
- where: src/values/motion/key-face.ts:200 (directionAt)
- scenario: Key [0, 0] to [10, 0] in one segment and supply a typed `lerpBy` that moves vertically to [0, 10] in the first quarter, stays there through the third quarter, then moves diagonally to [10, 0]. At the midpoint all three samples coincide, so facing falls back to 0 degrees. It should hold the 90-degree heading from the approach to the dwell.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: heading fallback searches other segments only
- confidence: sure

## A retarget can turn before it reaches its first stop
- where: src/values/motion/key-face.ts:197 (directionAt)
- scenario: Use an authored cubic from [0, 0] to [10, 10] with an out handle [5, 0] at phase 0 and an in handle [0, -5] at phase 1. Cue it from the current position [-10, 0], with face enabled. At the cue the angle is east, the authored path's starting direction. Halfway through the replacement departure span, the angle is already 45 degrees because the fraction along the replacement span is used on the authored cubic. Until the first later stop is reached, facing should hold the authored departure direction.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: the synthetic departure span is treated as an authored span
- confidence: sure

## Facing throws when a nullable position lerp hides the subject
- where: src/values/motion/key-face.ts:300 (change)
- scenario: Declare the followed channel as `p: number[] | null`, key two valid [x, y] stops, and use a typed `lerpBy` that sets p to null for the middle third of the segment to hide the subject. At phase 0.5 the position lerp returns a valid channel value, but facing indexes the null sample and throws. The absent position should provide no new heading.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: lerp samples are assumed to have the same shape as the stops
- confidence: sure

## Facing uses degree values on a mix whose heading channel uses radians
- where: src/values/motion/key-face.ts:111 (faceTrack)
- scenario: Cue a keys patch that faces along an upward segment into a mix with `r: angle({ turn: 2 * Math.PI })`. Supply the kit to the mix and omit it from the keys options. At half phase the facing track emits 90 into the radian channel instead of π/2. The mix already supplies its channels when building the voice, but the face track only consults the optional standalone kit.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: face construction ignores the resolved mix channel
- confidence: sure

## A late-starting custom lerp loses the incoming velocity on a retarget
- where: src/values/motion/key-bend.ts:67 (startDerivative)
- scenario: Retarget a moving scalar channel from its current value toward a new value with a typed lerp that holds for the first 80% of its parameter, then ramps linearly to the destination. Use linear keyframe easing. The lerp has a valid starting derivative of zero, but every probe sees the starting value, so it is classified as discrete and the bend is skipped. The subject stops abruptly instead of starting at its inherited velocity.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts
- size: function
- cause: fixed probes conflate a continuous initial hold with a discrete interpolator
- confidence: sure

## An antipodal quaternion key drops the incoming angular velocity
- where: src/values/motion/key-bend.ts:182 (turnBy)
- scenario: Retarget a rotating quaternion as it passes [0, 0, 0, 1] to the equivalent rotation [0, 0, 0, -1] with a linear keys span and a quat channel. The shortest-arc lerp represents the destination with the positive sign, so its w samples all equal the starting w even though the authored w values differ. The derivative heuristic marks that component discrete and turnBy abandons the entire quaternion bend, immediately stopping the rotation. It should continue at the inherited angular velocity before settling.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts
- size: function
- cause: endpoint-only heuristic mistakes quaternion sign alignment for a discrete component
- confidence: sure

## A paced track with an incompatible base forgets its arrival heading at a hold
- where: src/values/motion/key-face.ts:122 (faceTrack)
- scenario: Use a three-axis vec channel as in the incompatible-base path test, with two-coordinate keys and `pace: 'path'`. Retarget from the live three-coordinate position. Give a later curved span an incoming handle and easing `{ linear: [0, 0.5] }` so travel approaches the held stop with the curve's halfway tangent. The failed rebasing uses per-stop placement and easing, but the facing track cached 1 as that span's end parameter. At the stop the heading changes to the final tangent instead of holding the halfway heading it arrived with.
- evidence: read
- severity: low
- fix: src/values/motion/key-face.ts
- size: function
- cause: endpoint headings use authored pacing instead of effective placement
- confidence: sure

## Facing picks the outgoing direction at an early reversal in a custom lerp
- where: src/values/motion/key-face.ts:276 (lerpWay)
- scenario: Use a vertical custom lerp `[0, 100 * (u - 0.0001) ** 2]`, with its corresponding endpoint values as stops. Read exactly at phase 0.0001 with linear easing. The track arrives heading down and then reverses upward. Even though the read asks for the arriving heading, the fixed stencil cannot fit to the left, so it samples the right side and returns +90 degrees instead of -90 degrees.
- evidence: read
- severity: low
- fix: src/values/motion/key-face.ts
- size: function
- cause: sampling switches sides instead of shortening the stencil near an endpoint
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-path.ts
src/values/motion/key-sample.ts

<!-- done: 9 findings, files read: 4 -->
