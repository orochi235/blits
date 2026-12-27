## Path-paced facing turns before the corresponding position segment on a current start
- where: src/values/motion/key-face.ts:117 (directionAt)
- scenario: Cue a 1000 ms path-paced patch from current at [0, 0], with position stops [0, 0] at 0, [10, 0] at 0.9, and [10, 10] at 1 and a face track following position. At phase 0.6 the position reader uses the timed first segment because it has a base, so position is still traveling east. Facing uses whole-path distance and reports north 300 ms before the position reaches the corner. The heading should agree with the segment the position is traversing.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/values/motion/key-face.ts
- size: design
- cause: facing and position choose path placement independently
- confidence: sure

## Facing accepts a custom position interpolator but ignores its geometry
- where: src/values/motion/key-face.ts:73 (faceTrack)
- scenario: Give position [0, 0] and [10, 0] stops and a lerpBy callback that connects them along an arc, such as [10 * u, 20 * u * (1 - u)]. The position follows the arc while face writes east throughout, even when the tangent points northeast or southeast. The combination needs a tangent that follows the interpolator or a construction-time refusal that names the unsupported combination.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: facing builds a straight path from stops even when lerpBy defines a different path
- confidence: sure

## Delay overrides for a generated facing channel are silently skipped
- where: src/values/motion/patch.ts:207 (build)
- scenario: Key a position around a right-angle corner at phase 0.5, generate heading with face, and return 200 ms from delayBy for the heading channel and 0 for position. With a 1000 ms duration the heading should turn just after 600 ms under the documented per-channel delay. It turns just after 500 ms because the generated track skips delayBy and inherits position's delay.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/values/motion/key-face.ts
- size: function
- cause: generated track bypasses per-channel delay resolution
- confidence: sure

## A copied facing patch can throw while sampling a scalar track
- where: src/values/motion/patch.ts:453 (builtOf)
- scenario: Build a patch that keys a 2D position and a scalar speed and generates heading from position. Spread the patch and change face.along to speed, which is a valid name in KeyFace, leaving writes alone. Sampling the copy at an interior phase throws inside directionAt because faceTrack stores a null path under a type assertion. The same face on the same stops passed to keys is refused immediately with the offending track and stop named.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: rebuilding a copied patch bypasses face validation
- confidence: sure

## Mutating a sampled object changes the keyframe that produced it
- where: src/values/motion/patch.ts:485 (keyCopy)
- scenario: Key a plain object channel with a stop value such as { visible: true }, then sample at the stop and set the returned object's visible field to false. Sampling the same phase again yields false. Array-valued stops are isolated from mutation by the same sequence. The object stop should still return true because its sampled value is independent of the built stop.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: the keyframe copy passes plain objects through by reference
- confidence: sure

## Path pacing moves before a delayed first stop under step-start easing
- where: src/values/motion/patch.ts:331 (read)
- scenario: Key a straight position from [0, 0] at phase 0.25 to [100, 0] at 1 with pace 'path' and ease { steps: 2, jump: 'start' }. Sampling phase 0 already returns [50, 0] because the path reader clamps progress to 0 and then applies the start jump. Position should hold [0, 0] before phase 0.25, as it does with the same stops and pace 'stop', and only jump once the path starts.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts, src/values/motion/key-face.ts
- size: function
- cause: path easing runs on phases before the first stop
- confidence: sure

## Facing switches to the outgoing direction at an interior standstill
- where: src/values/motion/key-face.ts:141 (spanWay)
- scenario: Key [0, 0] with outgoing handle [20, 0] to [10, 0] with incoming handle [0, 0], with linear easing. The cubic travels east until phase 0.5 and west immediately afterward. At exactly 0.5 the tangent is zero and tangentAt substitutes the vector from the first control point to the endpoint, which points west. Face reports 180 degrees at the standstill where its documented last-direction rule calls for 0 degrees.
- evidence: read
- severity: low
- fix: src/values/motion/key-path.ts
- size: function
- cause: zero interior tangent falls through to a control-point chord
- confidence: sure

## Keyframe interpolation callbacks can return values of the wrong channel type
- where: src/values/motion/patch.ts:133 (KeysOptions)
- scenario: For a pose with numeric x, supply lerpBy: () => () => '10' on a numeric x track. The callback type accepts it, so p.at(0.5, subject, setting).x is declared as number | undefined but contains a string. The callback type should couple its result to the named channel, including in the options carried by copied patches.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: lerpBy erases the relationship between the channel name and the interpolator's result
- confidence: sure

<!-- A broad source search incidentally surfaced a historical audit excerpt about an infinite-duration delay issue already fixed in this snapshot. No prior audit file was opened or used for a finding. -->

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 8 findings, files read: 4 -->
