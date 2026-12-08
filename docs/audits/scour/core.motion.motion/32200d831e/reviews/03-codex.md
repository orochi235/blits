## Motion patches retain every distinct channel key for the life of the module
- where: src/values/motion/motion.ts:65 (MotionPatch constructor)
- scenario: A long-lived app creates and discards motion patches for dynamic channel names such as track IDs. Each distinct key and its array remain in the module-level cache after all patches for that key are gone, so repeated loads grow memory without a bound.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded module-level channel interning
- confidence: sure

## An infinite tween duration creates a tween that never advances
- where: src/values/motion/motion.ts:331 (TweenShape.ms)
- scenario: A caller calculates duration as distance divided by speed and gets Infinity at zero speed. The constructor accepts it, and dividing any finite elapsed time by Infinity leaves progress at zero forever. The duration should be rejected when resolved, including when returned by a per-subject callback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: positivity check accepts infinite duration
- confidence: sure

## A spring can start moving with no initial position or velocity supplied
- where: src/values/motion/motion.ts:197 (SpringShape constructor)
- scenario: A spring omits from and velocity and uses to: () => nextPosition(), where nextPosition consumes a layout sample. Initializing a subject reads one sample for its starting position and the next for its target, so the spring moves as soon as time advances. The documented default starts at the resolved target at rest.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: the implicit start and the target evaluate the same resolver independently
- confidence: sure

## A nested motion read can return the other patch's value and velocity
- where: src/values/motion/motion.ts:108 (MotionPatch.read)
- scenario: A scalar tween uses a custom easing that reads a known six-axis spring at an explicit time. With the scratch initially four axes wide, the spring's read replaces the shared scratch during the tween's evaluation. The tween finishes writing into the old arrays, then the wrapper extracts the first axis of the spring from the new arrays. The outer read should return the tween sample.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts
- size: function
- cause: result extraction looks up shared scratch again after a reentrant callback
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 4 findings, files read: 1 -->
