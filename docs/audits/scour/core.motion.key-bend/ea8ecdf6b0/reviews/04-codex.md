## Facing samples a custom interpolator outside its stated sampling domain
- where: src/values/motion/key-face.ts:276 (lerpWay)
- scenario: Use a custom 2D arc and an overshooting easing such as easeOutBack. At eased progress 1.08 all three heading samples are above 1. A curved interpolator continued as a polynomial can give a different heading from its endpoint, even though overshoot is meant to turn nothing and the sampler says it stays in 0..1.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sample direction chosen without bounding the starting parameter
- confidence: sure

## Facing loses the last heading inside a stationary portion of a custom lerp
- where: src/values/motion/key-face.ts:200 (directionAt)
- scenario: A custom lerp rises on the Y axis in its first quarter, pauses through the middle half, then moves right. Sample at phase 0.5 with linear easing on the only segment. All three local samples agree, so the search skips the rest of the current segment and returns 0 degrees instead of retaining the earlier 90-degree heading. A lerp that waits before rising similarly fails to show its first direction during the wait.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stationary fallback only searches other segments
- confidence: sure

## A path-paced instantaneous jump supplies a heading despite traveling no segment
- where: src/values/motion/key-face.ts:237 (travels)
- scenario: Set two vector stops at phase 0.5, from [0,0] to [0,10], with pace 'path' and face. Placement jumps immediately from first to last at phase 0.5 because the endpoints share a phase. The face reports 90 degrees both before and after, although an instantaneous jump should supply no direction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: path pace bypasses the duration check even when its total phase span is zero
- confidence: sure

## A face patch without its own kit writes degrees into a radians mix
- where: src/values/motion/key-face.ts:143 (faceTrack)
- scenario: Cue a keys patch with face but no patch-level kit into a mix whose heading channel is angle({ turn: 2 * Math.PI }). A vertical position segment writes 90 instead of π/2. The mix rebuild supplies its channels to the compiler, but the face builder only consults the patch-level kit.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: face construction bypasses the mix channel lookup
- confidence: sure

## A repeated endpoint suppresses whole-path overshoot or undershoot
- where: src/values/motion/key-path.ts:401 (spotAt)
- scenario: With pace 'path', key [0,0], [10,0], [10,0] and use easeOutBack. At eased progress 1.08 the search lands on the final zero-length span and sets its local fraction to zero, holding x at 10 instead of extending to 10.8. A repeated starting point similarly cancels undershoot.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: out-of-range distance can select a degenerate endpoint span
- confidence: sure

## A path-paced face at the final endpoint can fall back to zero degrees on its opening frame
- where: src/values/motion/key-face.ts:213 (firstWay)
- scenario: Use a vertical path with pace 'path' and a linear easing from 1 to 0. At phase 0 the face looks up the easing's starting point at the very end of its only segment, then looks for a nonexistent successor and returns 0. Just after phase 0 it returns 90 degrees, which is also the endpoint tangent at the easing's starting point.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint treated as an internal join with a following span
- confidence: sure

## A custom lerp with a late smooth departure loses its captured velocity
- where: src/values/motion/key-bend.ts:69 (startDerivative)
- scenario: Retarget a moving numeric subject through a lerp that holds its base for the first 80 percent and then ramps smoothly to the target, for example a + (b - a) * (Math.max(0, (u - 0.8) / 0.2) ** 2). Every derivative and midpoint probe equals a. The code treats that as evidence of a discrete channel and refuses to bend, so the subject stops abruptly instead of preserving its incoming speed at departure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint-only probes are treated as proof of discrete interpolation
- confidence: sure

## A discrete position channel can make its face flash a direction at the jump
- where: src/values/motion/key-face.ts:283 (lerpWay)
- scenario: Use a 2D position channel with last() interpolation, key [0,0] to [0,10], and follow it with face. At u = 0.5 the current sample is [0,10] and both preceding samples are [0,0]. The finite difference reports 90 degrees, while either side of the sample reports 0. The position never travels between the stops, so the jump should contribute no heading.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite differences include jumps on channels with known discrete lerps
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-path.ts
src/values/motion/key-sample.ts

<!-- done: 8 findings, files read: 4 -->
