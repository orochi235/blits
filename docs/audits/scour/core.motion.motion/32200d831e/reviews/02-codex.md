## Motion patches retain every distinct channel key for the lifetime of the module
- where: src/values/motion/motion.ts:65 (MotionPatch constructor)
- scenario: An application repeatedly builds and discards mixes with generated channel names or fresh symbol keys. Once the mixes and patches are gone, the module-level map still holds every key and its frozen array. The sharing cache should allow entries for unused channels to be reclaimed or bound how many it retains.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded module-level key cache
- confidence: sure

## A tween with an infinite duration never advances at finite voice times
- where: src/values/motion/motion.ts:329 (TweenShape.ms)
- scenario: A duration calculation such as distance divided by a temporarily zero speed returns Infinity. Both a constant Infinity and a per-subject callback returning Infinity pass the duration check. Every finite elapsed time divided by that duration is zero, so a tween between distinct endpoints stays at its start and never settles. The invalid duration should be rejected when resolved.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: duration validation omits finiteness
- confidence: sure

## A nested motion read can make the outer read return the inner motion's values
- where: src/values/motion/motion.ts:108 (MotionPatch.read)
- scenario: The first explicit read of a scalar tween with a due retarget invokes its per-subject duration callback. Have that callback read an initialized five-axis spring while the shared read buffers still have their initial four axes. Motions.read captured the old buffers, so it finishes sampling the tween into those, but MotionPatch.read fetches the new buffers and returns the spring's first position and velocity components. The result should come from the buffers used for the tween's evaluation.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: shared read buffers fetched again after callbacks
- confidence: sure

## A motion can classify a subject using a different callback result from the one it sampled
- where: src/values/motion/motion.ts:181 (StockShape.scalar)
- scenario: Give a glide a callback typed to return a number or a single-axis array which returns a scalar on its first lookup of a subject and an array on its next lookup. The first sample takes its position from the scalar but asks the callback again for its shape, so a numeric channel rejects that scalar sample as an array. Similarly, a spring with no explicit from uses separate calls to its to callback for the default start and target, so a callback that generates a fresh numeric target can start the spring moving even with default velocity. A fresh stretch should reuse each resolved value where its role is shared and derive its shape from the resolved value.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: reevaluating per-subject values during stretch initialization
- confidence: sure

## Inverted glide bounds are silently interpreted as valid edges
- where: src/values/motion/motion.ts:285 (GlideShape.box)
- scenario: A viewport resize makes a computed upper scroll bound smaller than the lower bound, for example bounds [0, -20]. Axis counts match, so a stationary glide starting at 0 springs toward -20 even though -20 is below the minimum. The glide should reject an inverted interval when resolving its bounds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: bounds validation checks dimensions only
- confidence: sure

## Changing a reused easing options object makes tween metadata disagree with its curve
- where: src/values/motion/motion.ts:321 (TweenShape constructor)
- scenario: Construct a tween with a mutable options object `{ steps: 2 }`, then set its steps property to 4 while configuring another effect. At one quarter of its duration the original tween still follows the compiled two-step curve, while its public motion metadata describes a four-step curve and implies a quarter-step advance there. The metadata should describe the curve the tween actually uses.
- evidence: read
- severity: low
- fix:
- size: function
- cause: easing descriptor retained by reference after compilation
- confidence: sure

## An outside glide whose coast ends exactly at the edge skips spring-back
- where: src/values/motion/motion.ts:253 (GlideShape.aim)
- scenario: Start at -60 with velocity 60, ms 1000, bounds [0, 500], and settle 0. The coast approaches 0 without ever entering the interval. A reflecting glide springs back immediately, but the spring and stop edge modes use the same target 0 for a free coast and a spring-back, and the solver picks the free coast. The documented outside-release rule calls for spring-back in every edge mode unless the subject coasts inside.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts, src/values/motion/motions.ts
- size: design
- cause: bounded stretch encodes two different trajectories with the same target
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 7 findings, files read: 1 -->
