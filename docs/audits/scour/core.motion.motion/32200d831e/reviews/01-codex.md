## Motion patches retain every distinct channel key for the lifetime of the module
- where: src/values/motion/motion.ts:65 (MotionPatch constructor)
- scenario: Create and dispose of mixes for successive dynamic schemas, each with a new channel key such as a generated string or a fresh symbol. Even after the mixes and patches are collected, the module-level map retains every key and its frozen one-element array. Storage should be reclaimable or bounded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded module-level interning
- confidence: sure

## An infinite tween duration leaves the tween at its starting value indefinitely
- where: src/values/motion/motion.ts:331 (TweenShape.ms)
- scenario: Pass `ms: Infinity`, directly or via a per-subject duration callback. The positive check accepts it, but every finite elapsed time produces zero progress and the tween never finishes. The constructor or callback validation should reject a nonfinite duration.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing finite duration check
- confidence: sure

## A spring with the default start can move toward a second reading of its target
- where: src/values/motion/motion.ts:197 (SpringShape constructor)
- scenario: Give a spring only a `to` callback that takes a value from an external source, such as `() => nextPosition++`, and let the mix meet a subject. The callback is used as both the start and the target, so consecutive calls supply different positions and the spring moves. The default start should reuse the initial target it sampled and start there at rest.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: default start and target resolve the same callback independently
- confidence: sure

## Reversed glide bounds can move a stationary subject even though no valid interval exists
- where: src/values/motion/motion.ts:285 (GlideShape.box)
- scenario: Use a scroll glide with `bounds: [0, contentSize - viewportSize]` when the content is 20 pixels shorter than the viewport, so the callback returns `[0, -20]`. A stationary subject at 0 springs to −20, which is below the declared minimum. The glide should reject inverted bounds when resolving them instead of building a stretch for an impossible interval.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bounds validation checks axis counts only
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 4 findings, files read: 1 -->
