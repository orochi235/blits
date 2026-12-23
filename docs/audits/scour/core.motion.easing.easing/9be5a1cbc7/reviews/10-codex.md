## A step can stay on its previous plateau at its exact boundary
- where: src/values/motion/easing/easing.ts:174 (stepsCurve)
- scenario: Read `curve({steps: 50})(29 / 50)`, for example 580 ms through a one-second tween. The represented progress is 0.58, but multiplication gives 28.999999999999996, so the curve returns 28/50 at the start of step 29 instead of 29/50.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts
- size: function
- cause: floor of a rounded product without checking the boundary
- confidence: sure

## Owner validation rejects forward linear curves with an invisible duplicate stop
- where: src/values/motion/easing/monotone.ts:10 (forwardCurve)
- scenario: Use `{linear: [0, [0.25, 0.5], [0.1, 0.5], [0.75, 0.5], 1]}` for an owner remap. The curve approaches 0.25 from the left, jumps to 0.75 at the tie and increases afterward. The middle 0.1 is never observable, but the monotonicity check compares it with 0.25 and refuses the remap.
- evidence: read
- severity: low
- size: function
- cause: tests every authored stop instead of the evaluated edges of each equal-input run
- confidence: sure

## Owner validation rejects decreases outside the interval the owner plays
- where: src/values/motion/easing/monotone.ts:10 (forwardCurve)
- scenario: Give an owner `{linear: [[1, -1], [0, 0], [1, 1]]}`. Its curve is identity throughout the played interval, and childTime supplies its own continuation before that interval. The unused decrease from -1 to 0 nevertheless causes cueing the owner to throw.
- evidence: read
- severity: low
- size: function
- cause: monotonicity scan includes portions outside the child clock's domain
- confidence: sure

## A held linear tween reports motion just before its jump
- where: src/values/motion/easing/tweened.ts:51 (eased)
- scenario: Tween 0 to 1 over 1000 ms with `{linear: [0, [0, 0.5], [1, 0.5], 1]}` and read at 499.95 ms. The value is locally constant at 0, but the difference interval crosses the jump and reports about 5000 units per second. A replacement can inherit that speed while the subject is still stationary.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: finite-difference window crosses a piecewise-linear breakpoint
- confidence: sure

## A held linear remap reports a speed spike before its jump
- where: src/values/motion/easing/remap.ts:74 (remapSlope)
- scenario: Remap 0 to 1000 ms over 1000 ms using `{linear: [0, [0, 0.5], [1, 0.5], 1]}`. At 499.9995 ms, a function patch that moves at constant speed in source time is frozen at source time 0, but its read multiplies that speed by about 500000. The same curve used by an owner gives a child a false clock speed over the wider difference interval in `childSpeed`.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: remap speed estimates cross piecewise-linear jumps while the sampled clock is on a hold
- confidence: sure

## A function patch's velocity callback can overwrite its reported position
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: For a two-axis channel, have a function patch reuse a number array for callback results. Its `at` fills the array with position [10, 20] and its `velocity` fills the same array with rate [1, 2]. The handle read returns [1, 2] for both because it snapshots the value after the velocity call.
- evidence: read
- severity: low
- size: function
- cause: retains callback-owned position storage across the next callback
- confidence: sure

## A wave advertises a __proto__ write that its standalone callback omits
- where: src/values/motion/easing/wave.ts:117 (wave)
- scenario: Construct `wave<null, { __proto__: number }>(100, { depth: { ['__proto__']: 5 } })` and read the patch at phase 0.25 as a standalone callback. Its writes list contains the key, but assignment to a plain output object hits the inherited prototype setter and the numeric output is lost. The standalone keys test in test/values/motion/keys.test.ts covers the same channel spelling.
- evidence: read
- severity: low
- size: line
- cause: dynamic output key assigned over an inherited setter
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 7 findings, files read: 6 -->
