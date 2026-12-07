## Prototype property names bypass unknown-easing validation
- where: src/values/motion/easing/easing.ts:227 (curve)
- scenario: A JavaScript caller or configuration supplies `"constructor"` as an easing name → the lookup returns Object and the easing can produce NaN during interpolation instead of rejecting the unknown name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited properties in the named easing lookup
- confidence: sure

## Owner remap inversion delays a child at the window end until after a plateau
- where: src/values/motion/easing/remap.ts:93 (ownTime)
- scenario: An owner maps [0, 100] over 100 ms with `{ linear: [0, [1, 0.5], 1] }` → the child clock first reaches 100 at 50 ms, but the inverse schedules a child boundary at source time 100 for 100 ms instead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint shortcut skips the first-arrival search
- confidence: sure

## Owner validation accepts a piecewise-linear curve that reverses the child clock
- where: src/values/motion/easing/remap.ts:48 (forward)
- scenario: An owner uses `{ linear: [0, [0.501, 0.5004], [0.500, 0.5008], 1] }` → all 512 sampled intervals pass validation, but the children run backward between the two interior control points and the inverse assumes the curve is monotonic.
- evidence: read
- severity: low
- fix:
- size: function
- cause: uniform sampling skips a reversal between knots
- confidence: sure

## A tween reports completion when an overshooting curve first crosses the goal
- where: src/values/motion/easing/tweened.ts:65 (eased)
- scenario: A tween uses `{ linear: [0, [1, 0.5], [1.2, 0.75], 1] }` and is sampled at half its duration → the evaluator reports arrival even though the requested stretch still has an overshoot ahead.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: completion is inferred from position instead of progress
- confidence: sure

## A throwing custom easing leaves its input cached with another sample's result
- where: src/values/motion/easing/tweened.ts:27 (left)
- scenario: A custom easing returns 0.25 at one progress and throws at the next → retrying the throwing progress reuses the previous 0.75 remaining share instead of invoking the easing again.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cache keys are committed before the easing succeeds
- confidence: sure

## Function-patch reads drop the frozen opening frame
- where: src/values/motion/easing/velocity.ts:79 (fnRead)
- scenario: Cue a function patch with a velocity callback and `freeze: 'before'`, then call its handle's `read(subject, -1)` → it returns undefined even though the voice shows the opening value and should report zero velocity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: negative time rejected before applying the opening freeze
- confidence: sure

## Latest-frame reads miss function patches running backward without a first pass
- where: src/values/motion/easing/velocity.ts:78 (fnRead)
- scenario: Cue a 100 ms function patch with a velocity callback, infinite looping, and a negative rate, then advance and probe it at negative voice time → the patch displays a frame but its handle's untimed read returns undefined because the frame lookup discards negative time. Supplying that negative time explicitly reads the patch.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: latest-frame lookup treats beginless time as pre-start time
- confidence: sure

## A function-patch read loses shared keep state during initialization
- where: src/values/motion/easing/velocity.ts:103 (fnRead)
- scenario: Explicitly read a function patch before its first probe. Its value callback stores its calculated derivative in a record returned by `setting.keep(key, init)`, and its velocity callback reads that same key → the velocity callback gets a fresh record and reports the initializer's derivative instead of the one calculated for this sample.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the read setting never retains newly initialized keep entries
- confidence: sure

## Wave copies can play channels absent from their declared writes
- where: src/values/motion/easing/wave.ts:102 (at)
- scenario: Copy a wave for `x` with `{ ...p, wave: { depth: { y: 1 } } }` as the patch API permits → the sampler emits `y` but the copied patch still declares `x`, so the mix drops the new output as an undeclared channel.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: copied wave options and patch write metadata resolve separately
- confidence: sure

## An undefined optional wave depth poisons the channel
- where: src/values/motion/easing/wave.ts:73 (planOf)
- scenario: Build a wave with `depth: { x: maybeDepth }` where the optional depth is undefined → the wave registers and emits `x` with NaN instead of omitting its contribution or rejecting the depth.
- evidence: read
- severity: low
- fix:
- size: function
- cause: present depth keys are cast to numbers without checking their values
- confidence: sure

## CSS linear extrapolation uses the wrong value before coincident opening stops
- where: src/values/motion/easing/easing.ts:207 (linearCurve)
- scenario: Evaluate `curve({ linear: [[0, 0.25], [0.5, 0.25], 1] })(0.1)` → it returns 0.5, the value after the jump, whereas CSS holds the first output 0 until the coincident stops are reached.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts
- size: function
- cause: coincident endpoints always select the right-hand output
- confidence: sure

## Tween velocity spikes before a step that has yet to happen
- where: src/values/motion/easing/tweened.ts:57 (eased)
- scenario: Read a tween from 0 to 100 over 1 second using `{ steps: 2 }` at 499.95 ms → the position is still constant at 0, but the derivative window straddles the jump at 500 ms and reports 250,000 units per second instead of zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numerical differentiation smears a discrete step over neighboring samples
- confidence: sure

## A remap suppresses velocity while the elapsed time exposed to the patch keeps moving
- where: src/values/motion/easing/velocity.ts:91 (fnRead)
- scenario: Remap a 100 ms function patch over source window [0, 200]. Its value is `setting.elapsed` and its declared velocity is 1000 source units per second → past source time 100 the phase holds at 1 but its displayed value keeps changing. The read reports zero velocity.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: phase clamping is mistaken for clamping the source clock
- confidence: sure

## Files read
src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts
<!-- done: 13 findings, files read: 5 -->
