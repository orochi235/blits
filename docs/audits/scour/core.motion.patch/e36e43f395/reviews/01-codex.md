## Motion patches retain every distinct channel name for the lifetime of the module
- where: src/values/motion/motion.ts:65 (MotionPatch constructor)
- scenario: An editor repeatedly opens and closes scenes with generated property names and creates a tween per animated property. Even after the scenes, mixes, and tweens are collected, each unique channel string and its writes array stay in the module-wide Map indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded strong interning cache
- confidence: sure

## Sparse keyframes invent a stop for channels named after Object.prototype properties
- where: src/values/motion/patch.ts:138 (build)
- scenario: Key `toString` from 0 to 10 at phases 0 and 1 and key only `opacity` at phase 0.5. The middle delta inherits Object.prototype.toString, so the number track acquires a function-valued middle stop. Its standalone sample at 0.5 gives a function where it should give 5.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited property treated as a stop
- confidence: sure

## Spring starts moving when its default start and target come from a sampled callback
- where: src/values/motion/motion.ts:197 (SpringShape constructor)
- scenario: Create a spring with `to: () => randomPoint()` and omit `from` and `velocity` to give each subject a randomly chosen resting position. Initialization calls the same sampler for the start and target separately, so the subject springs from one random point toward another. The documented default starts the subject at its chosen target at rest.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: default start and target independently resolve the same callback
- confidence: sure

## A reflecting glide can calculate its rest and its trajectory against different bounds
- where: src/values/motion/motion.ts:234 (GlideShape.aim)
- scenario: A bounds callback reads and consumes a pending layout limit, returning [0, 100] once and the current [0, 200] thereafter. An elastic glide from 0 at 150 units/s with a 1000 ms time constant calculates a resting point of 50 using the first call. The same release reads bounds again in edges and coasts toward 150 without bouncing. Stored edges and the goal for one release should use the same limits.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts, src/values/motion/laws/changes.ts
- size: design
- cause: aim and edge capture resolve bounds separately
- confidence: sure

## An infinite tween duration is accepted and the subject never advances
- where: src/values/motion/motion.ts:320 (TweenShape.ms)
- scenario: A duration calculated as distance divided by a speed setting becomes Infinity when speed is zero and distance is positive. A tween from 0 to 10 with that duration constructs and every finite elapsed sample still has progress 0. A duration that cannot complete should be rejected when resolved, as it is for a glide's time constant.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duration check admits Infinity
- confidence: sure

## Mutating a standalone keyframe sample changes later samples of the patch
- where: src/values/motion/patch.ts:548 (keys.at)
- scenario: Sample a keyed position array at phase 0, then offset the returned array for display. The endpoint fast path returns the stored stop array, so the offset also changes future reads of phase 0 and interpolation toward the next stop. The caller should be able to change the mutable value in a fresh delta without changing the patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint samples expose cached mutable stop values
- confidence: sure

## A retarget can reverse direction when its channel lerp is nonlinear
- where: src/values/motion/patch.ts:366 (read)
- scenario: Retarget a subject moving at +10 units/s from 0 to 100 over one second with linear easing and a custom channel lerp `a + (b - a) * u * u`. The lerp leaves 0 at zero speed, yet the bend subtracts 100 units/s as if the lerp were linear. The combined segment starts at -90 units/s instead of the documented +10 units/s.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint secant substituted for starting derivative
- confidence: sure

## Standalone key reads drop an own channel named __proto__
- where: src/values/motion/patch.ts:493 (readKeys)
- scenario: Author a keyframe with an own computed property `{ ['__proto__']: 5 }`, as can occur when field names come from imported data. The patch lists the channel in writes, but at() assigns its value into a plain object and triggers the inherited __proto__ setter. The returned delta has no own channel with the value 5.
- evidence: read
- severity: low
- fix:
- size: function
- cause: bracket assignment hits an inherited setter
- confidence: sure

## Numeric keyframe channel names reach option callbacks as strings
- where: src/values/motion/patch.ts:537 (keys)
- scenario: For a pose typed as `{ 0: number; 1: number }`, pass `delayBy: channel => channel === 0 ? 200 : 0`. The callback is typed to receive 0 or 1, but receives the strings from Object.keys, so channel 0 moves immediately. The same mismatch affects easeBy and lerpBy.
- evidence: read
- severity: low
- fix:
- size: design
- cause: reflected string keys cast to the author's keyof type
- confidence: sure

## A nested motion read can replace the result of the outer read
- where: src/values/motion/motion.ts:111 (MotionPatch.read)
- scenario: In a fresh process, read a scalar tween whose custom easing samples a known six-axis glide with read(). When the nested read first widens the shared four-axis scratch buffer, the outer sampler finishes into the old buffer. The outer read then uses the new buffer and returns the glide's first axis instead of the tween's sample.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts
- size: function
- cause: result decoded from the current global buffer instead of the buffer used for sampling
- confidence: sure

## A key patch's kit silently overrides the receiving mix's interpolator
- where: src/values/motion/patch.ts:149 (build)
- scenario: A published patch supplies its kit for compatibility and leaves lerpBy unset. Cue it into a mix whose channel has the same kind and fold arithmetic, with a different lerp. The compatibility check accepts it, but the patch kit's lerp is stored as a track override and runs in place of the mix's lerp. The documented mix-lerp default should apply unless lerpBy is provided.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/gpu/runners/keys-pack.ts
- size: design
- cause: standalone interpolation fallback conflated with an explicit override
- confidence: sure

## Files read
src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 11 findings, files read: 2 -->
