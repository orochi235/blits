## Whole-path pacing clips overshoot when the endpoint has a repeated stop
- where: src/values/motion/key-path.ts:405 (spotAt)
- scenario: Give a path-paced position track the stops [0,0], [10,0], [10,0] and a back easing. Once eased progress exceeds 1, the search runs past the moving span to the final zero-length span and returns fraction 0. The position sticks at [10,0] during the overshoot, whereas removing the repeat lets it travel beyond [10,0]. A repeated opening stop likewise suppresses negative eased progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: extrapolation selects a zero-length boundary span
- confidence: sure

## Facing skips movement elsewhere in the current lerp segment during a hold
- where: src/values/motion/key-face.ts:200 (directionAt)
- scenario: Use a supported position lerp that travels vertically in the first half of a single segment and returns the destination throughout its second half. At phase 0.75 all three samples match, so the code searches earlier segments and then later segments and returns 0 degrees. The rider should retain the 90-degree heading it had earlier in the same segment. A segment that initially holds and then travels has the equivalent problem when finding its first direction.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a local standstill is treated as a stationary segment
- confidence: sure

## Facing samples overwrite the position already read from a borrowed lerp result
- where: src/values/motion/key-face.ts:282 (lerpWay)
- scenario: Use the reusable-result vertical lerp already exercised in key-face.test.ts, with the usual writes order of position then heading. At phase 0.5 readKeys stores the borrowed position [0,5], then the heading samples write into the same array at 0.5, 0.4999, and 0.4998. The returned position is [0,4.998]. Copying the individual samples protects the heading calculation but leaves the position exposed. At a held stop this corruption is absent, which makes the end of the segment jump.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: the position can remain borrowed across heading samples
- confidence: sure

## Facing throws when a nullable position lerp returns null between vector stops
- where: src/values/motion/key-face.ts:283 (lerpWay)
- scenario: Define a pose with p: number[] | null and use lerpBy to return null over the middle third, for example to hide an actor while it switches tracks. Both stops hold [x,y], so the facing option passes validation and the lerp's declared result is valid. Reading the middle evaluates change with null samples and throws on p[i], instead of reading the pose and handling the absence of a direction.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a lerp sample is assumed to have the shape of its authored endpoints
- confidence: sure

## Retargeting can mistake a continuous lerp with a delayed start for a step
- where: src/values/motion/key-bend.ts:69 (startDerivative)
- scenario: Retarget a moving numeric value from current with a custom lerp that holds a through u = 0.8 and then linearly reaches b at 1. All the slope and intermediate samples equal a, so the code returns NaN as it would for a step. The continuous lerp has a finite zero departure slope and should receive the bend that carries the subject's incoming speed. An equivalent wait in the segment easing, with an ordinary linear lerp, receives the bend.
- evidence: read
- severity: low
- fix:
- size: design
- cause: endpoint-only samples conflate a continuous hold with a discrete lerp
- confidence: sure

## Path-paced facing ignores a retarget bend after the first stop
- where: src/values/motion/key-face.ts:253 (heading)
- scenario: Retarget eastward motion onto a path-paced right-angle path from [0,0] through [10,0] to [10,10] with a different initial speed. The bend spans the full track duration, so three quarters of the way through the position still has a horizontal correction with a nonzero derivative, while facing uses only the authored vertical span and reports 90 degrees. The exception for travel into the first stop has already ended.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts, src/values/motion/patch.ts
- size: design
- cause: heading samples the unbent path
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-path.ts
src/values/motion/key-sample.ts
<!-- done: 6 findings, files read: 4 -->
