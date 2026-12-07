## Inherited object properties pass easing-name validation
- where: src/values/motion/easing/easing.ts:228 (curve)
- scenario: A JavaScript caller supplies the unknown easing name `constructor` or `__proto__`. The lookup returns the Object constructor or prototype, so evaluation produces a nonnumeric result or throws later instead of rejecting the unknown name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited property lookup
- confidence: sure

## A small CSS linear start jump is interpreted as a finite slope
- where: src/values/motion/easing/easing.ts:117 (startSlope)
- scenario: A retarget uses `{ linear: [0.0005, 1] }`. This easing starts halfway through the first tenth of a percent of the move, but the finite probe reports a slope of about 501. The retarget tries to match that finite slope even though the initial jump cannot be matched.
- evidence: read
- severity: low
- fix:
- size: function
- cause: CSS linear curves fall back to an amplitude threshold
- confidence: sure

## Inverting an owner remap misses the start of a final plateau
- where: src/values/motion/easing/remap.ts:93 (ownTime)
- scenario: An owner remaps `[0, 1000]` over 1000 ms with `{ linear: [0, [1, 0.5], 1] }`. Its children first read 1000 ms at owner time 500 ms, but converting a child's start or end at 1000 ms back to owner time yields 1000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint shortcut bypasses the first-hit search
- confidence: sure

## An owner remap can pass validation while reversing its children's clock
- where: src/values/motion/easing/remap.ts:43 (forward)
- scenario: Use `{ linear: [0, [0.5008, 0.5004], [0.5005, 0.5008], 1] }` for an owner. The check samples at 0.5 and 0.501953125 and misses the backwards segment between them. Children then run backwards in the segment, and inverting their clock assumes the predicate is monotone.
- evidence: read
- severity: low
- fix:
- size: design
- cause: fixed-interval sampling of arbitrary curves
- confidence: sure

## Bézier inversion can accept a point far from the requested output
- where: src/values/motion/easing/easing.ts:58 (bezier)
- scenario: For `{ bezier: [0, 1, 0, 1] }` at progress 0.00000001, the first Newton iterate passes the absolute x error check and returns about 0.00000003. The actual solution is at the cube root of progress and returns about 0.00645.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absolute input tolerance at a vertical tangent
- confidence: sure

## A tween can report that it landed while its easing still has motion ahead
- where: src/values/motion/easing/tweened.ts:65 (eased)
- scenario: Tween from 0 to 100 over 1000 ms using `{ linear: [0, [1, 0.5], [1.2, 0.75], 1] }`. A landing check at 500 ms sees zero distance left and latches the subject as landed. At 750 ms the tween reads 120, but the handle continues to report it landed and a fade scheduled at rest can begin early.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: completion inferred from instantaneous position share
- confidence: sure

## Retrying a failed easing evaluation returns a stale sample
- where: src/values/motion/easing/tweened.ts:27 (left)
- scenario: A custom easing throws once and succeeds on retry. If the host catches the error and retries the same tween progress, the memo already has that easing and progress as its key, so it returns the last successful sample's remaining share without calling the easing again.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cache key published before the value is computed
- confidence: sure

## A frozen-before function patch cannot be read at negative voice time
- where: src/values/motion/easing/velocity.ts:79 (fnRead)
- scenario: Use a function patch with a velocity and `freeze: 'before'`. Once a frame has sampled its held first value, read the handle explicitly at -50 ms. The early guard returns undefined even though the voice shows the value at 0 ms and its velocity is zero.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: negative time rejected before applying the voice's freeze
- confidence: sure

## A function patch's velocity method loses its receiver
- where: src/values/motion/easing/velocity.ts:112 (fnRead)
- scenario: A function patch with a method `velocity() { return { x: 1000 / this.duration }; }` uses its patch's duration. The handle calls it as a detached function and throws when it reads `this.duration`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: callback detached from the patch
- confidence: sure

## A remapped function patch can report zero velocity while its elapsed time moves
- where: src/values/motion/easing/velocity.ts:91 (fnRead)
- scenario: A 100 ms function patch returns `{ x: setting.elapsed }` and supplies a velocity of 1000 units per second. With a remap window of `[50, 150]`, the patch keeps changing after source time 100 ms because only phase clamps. Its reported velocity drops to zero for the second half of the remap even though source time still advances at one ms per voice ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: phase clamping treated as elapsed-time clamping
- confidence: sure

## Copying a wave with a different depth channel leaves its declared writes stale
- where: src/values/motion/easing/wave.ts:102 (wave)
- scenario: Copy a wave with depth `{ x: 1 }` using a replacement `wave` option with depth `{ y: 1 }`, as the public patch type allows. The copied patch emits `y` but still declares just `x`, so folding drops the new contribution.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: declared channels captured from the original options
- confidence: sure

## A stepped remap lends a velocity spike just before its jump
- where: src/values/motion/easing/velocity.ts:126 (remapSlope)
- scenario: Play a linear 1000 ms function patch through a remap using `{ steps: 2 }`. At 499.9995 ms the output is still held at its initial value and its velocity is zero. The derivative probe straddles the 500 ms jump and multiplies the supplied patch velocity by about 250,000. A replacement cued at that time inherits the spike.
- evidence: read
- severity: low
- fix:
- size: function
- cause: centered derivative probe crosses a discontinuity
- confidence: sure

## An undefined optional wave depth produces NaN
- where: src/values/motion/easing/wave.ts:73 (planOf)
- scenario: Build a wave with `depth: { x: enabled ? 1 : undefined }` while disabled. The key is counted as a write and its undefined depth is multiplied by the wave value, yielding NaN on every sample. An absent optional depth should emit no contribution.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: optional depth cast to number without filtering
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 13 findings, files read: 5 -->
