## A paced curved retarget starts with the wrong velocity
- where: src/values/motion/key-bend.ts:87 (derivativeAt)
- scenario: Retarget a moving 2D subject from its current position toward one later key with an incoming Bézier handle, linear easing and `pace: 'stop'` or `'path'`. For example, leave [0, 0] for [10, 10] with an incoming handle [0, -5]. The rebased cubic's first control point is the base itself. The length lookup interpolates the parameter linearly within the first lookup interval, so the actual cubic displacement there is quadratic in elapsed time and its starting derivative is zero. The bend subtracts a nonzero nominal path velocity, so the resulting starting velocity is the incoming velocity minus that nominal velocity, instead of the incoming velocity.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: retarget uses ideal arc-length tangent instead of the sampled path derivative
- confidence: sure

## A paced path can stop honoring a valid overshooting easing when a handle is added
- where: src/values/motion/key-segment.ts:168 (place)
- scenario: Animate a 2D point from [0, 0] to [10, 0] with `pace: 'path'` and `ease: 'easeOutBack'`. The point overshoots 10 on the straight span. Give the destination an incoming handle [-2, 0], which keeps the same straight geometric route. The point now stops at 10 throughout the overshoot. `place` supplies the same out-of-range distance to both spans, but the straight reader extrapolates while the curved reader clamps its table lookup. At a constant distance pace, changing the parameterization of this route should preserve how the common easing traverses it.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: straight and curved spans disagree on out-of-range path distance
- confidence: sure

## Mutating a patch's input writes array can make an active voice settle while it is still contributing
- where: src/values/motion/patch.ts:66 (patch)
- scenario: Build a function patch that writes x from a mutable `(keyof Pose)[]` initially containing x, then cue it. Reuse that array with y in it to build a second effect. The first voice's already-resolved fold slots still target x, but its settle-to-rest check now only looks for y. When that check runs, the voice can settle with x still nonzero. Each patch needs to keep the channel list it was given so its advertised writes, rest check and fold slots agree.
- evidence: read
- severity: medium
- fix: none beyond where
- size: line
- cause: patch aliases the caller's mutable writes array
- confidence: sure

## Function patch option methods lose their original receiver
- where: src/values/motion/patch.ts:76 (patch)
- scenario: Pass a class instance as patch options with `writes` listing x, a private `#initial` field and `state() { return { x: this.#initial }; }`. The instance type satisfies the factory options, but on its first subject the engine calls the initializer as a method on the returned patch. Accessing the private field throws, so the patch never produces a sample. The factory needs to preserve the receiver for option methods, as the keyframe factory already does.
- evidence: read
- severity: medium
- fix: none beyond where
- size: function
- cause: option methods are stored without their receiver
- confidence: sure

## Retargeting uses an old starting slope after a custom easing changes
- where: src/values/motion/patch.ts:395 (read)
- scenario: An animation control selects the blend between linear and quadratic easing through a shared function `u => linearShare * u + (1 - linearShare) * u * u`. Retarget a moving subject with `linearShare = 1`, then set it to 0 and start a new retarget with the same function. The second retarget evaluates its position with the quadratic easing but subtracts the linear easing's starting slope from the bend. Its starting velocity is off by the entire unbent linear segment velocity. The two retargets should use the easing that actually plays at their respective starts.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts, src/values/motion/key-bend.ts
- size: function
- cause: custom easing slope is cached globally by function identity
- confidence: sure

## A terminal jump loses its final value when the channel has no earlier stop
- where: src/values/motion/key-segment.ts:54 (locate)
- scenario: Author a sparse track that holds x = 10 until the end and jumps to x = 20 there, with two x stops at phase 1. The exact end and the phase-1 hold of a finite frozen voice both return 10 because the before-first branch wins over the terminal branch. Add a redundant x = 10 stop at phase 0 and the same end now returns 20. The terminal jump should reach the same final value with or without the redundant stop.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/engine/lanes/keys/keyrows.ts, src/gpu/runners/keys.ts
- size: function
- cause: the start bound takes precedence when it ties the final bound
- confidence: sure

## An omitted keyframe value can require an unrelated kit channel
- where: src/values/motion/patch.ts:586 (keys)
- scenario: Build stops with x from an animation form and `angle: form.angle`, where the optional field is unset at every stop. The build skips every undefined angle and standalone samples contain only x, but cue still checks the angle channel. A patch authored with an angle kit cannot play on a mix with an ordinary numeric angle channel even though the patch never sets that channel. Leaving the field out of the same form-derived object makes the cue succeed.
- evidence: read
- severity: low
- fix: none beyond where
- size: line
- cause: writes discovery includes undefined values that track construction ignores
- confidence: sure

## A paced retarget faces along the authored path after the bend changes its heading
- where: src/values/motion/patch.ts:398 (read)
- scenario: Retarget a subject at [0, 0] moving east at 10 units per second onto a 1000 ms path through [10, 0] to [10, 10], with linear easing, `pace: 'path'` and `face` along the position track. The bend corrects the path's original 20 units per second on x and remains active after the corner. At phase 0.75, x is still changing while y increases, but the angle is 90 degrees because it comes from the original vertical segment. The documented exception for heading before the first stop has already passed.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts, src/values/motion/key-face.ts
- size: function
- cause: facing does not include the retarget correction applied to position
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 8 findings, files read: 3 -->
