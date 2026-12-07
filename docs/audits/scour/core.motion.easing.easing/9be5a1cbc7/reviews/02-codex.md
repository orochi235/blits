## A flat Bézier time axis makes the easing jump near the midpoint
- where: src/values/motion/easing/easing.ts:58 (bezier)
- scenario: The valid CSS curve `{bezier: [1, 0, 0, 1]}` has `x(t) = 0.5 + 4(t - 0.5)^3`. At input `0.50000005` the solver accepts its initial guess near `t = 0.5` and returns about `0.500000075`, while the actual root gives an output near `0.50348`. As the input error crosses the tolerance, output jumps from the initial guess toward the root.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts
- size: function
- cause: convergence measured on a nearly flat input axis
- confidence: sure

## A CSS linear easing extrapolates a doubled first stop from the wrong side
- where: src/values/motion/easing/easing.ts:207 (linearCurve)
- scenario: `curve({linear: [[0, 0.25], [0.5, 0.25], 1]})(0.1)` returns `0.5`. Before a doubled first input the curve should hold the first output, `0`, so the jump occurs at `0.25`.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts
- size: line
- cause: equal-input extrapolation always picks the later stop
- confidence: sure

## An owner's inverse schedules children late when the clock holds at its final time
- where: src/values/motion/easing/remap.ts:93 (ownTime)
- scenario: An owner remaps `[0, 1000]` over `1000` ms with `{linear: [0, [1, 0.5], 1]}`. Its children first read `1000` at owner time `500`, but a child's start or hit at source time `1000` maps back to `1000` ms rather than `500`.
- evidence: read
- severity: medium
- size: line
- cause: final endpoint bypasses the first-crossing search
- confidence: sure

## Owner remaps accept short backward stretches between validation samples
- where: src/values/motion/easing/remap.ts:48 (forward)
- scenario: An owner using `{linear: [0, [0.501, 0.5005], [0.5005, 0.501], 1]}` passes every sampled check because the two turning points fall between `0.5` and `0.501953125`. Its children's clock then moves backward and an instant in that range can have multiple crossings, even though the inverse assumes a nondecreasing curve.
- evidence: read
- severity: medium
- size: design
- cause: fixed-grid validation misses piecewise breakpoints
- confidence: sure

## A tween can report that it landed while it is still moving
- where: src/values/motion/easing/tweened.ts:65 (eased)
- scenario: A 1000 ms tween uses `{linear: [0, [1, 0.25], [1.1, 0.5], 1]}`. At 250 ms its position equals the target but the curve then overshoots. Sampling at 250 ms makes `landed` mark the run as settled, so a fade waiting for rest can start before the remaining motion plays.
- evidence: read
- severity: medium
- size: line
- cause: completion inferred from position instead of progress
- confidence: sure

## Retrying a failed easing sample can return a different tween's value
- where: src/values/motion/easing/tweened.ts:27 (left)
- scenario: After a linear tween has sampled `u = 0.25`, a custom easing throws on its first call at `u = 0.5`. A retry at that same progress skips the callback and uses the previous tween's cached `0.75` share, even if the callback would now succeed, because the failed call already replaced the cache key.
- evidence: read
- severity: low
- size: line
- cause: cache key published before evaluation succeeds
- confidence: sure

## A remapped function patch can change value while its read reports zero velocity
- where: src/values/motion/easing/velocity.ts:91 (fnRead)
- scenario: A 1000 ms function patch writes `x = setting.elapsed / 1000` and supplies `velocity: () => ({x: 1})`. Remap its window to `[1000, 2000]` over 1000 ms. At voice time 500 ms its reading gives `x = 1.5` and velocity zero. Its source clock still advances one millisecond per voice millisecond, so the supplied velocity should remain 1 even though phase is clamped.
- evidence: read
- severity: medium
- size: line
- cause: phase clamp treated as a stopped source clock
- confidence: sure

## Function patch velocity loses the patch receiver
- where: src/values/motion/easing/velocity.ts:112 (fnRead)
- scenario: A function patch defines a `velocity` method with an explicit patch `this` parameter and computes speed from `this.duration`. A handle read calls `at` with the patch receiver but invokes the extracted `velocity` with undefined as its receiver, throwing on `this.duration`.
- evidence: read
- severity: low
- size: line
- cause: method invoked as a standalone callback
- confidence: sure

## Copying a wave with a new depth channel leaves its write list stale
- where: src/values/motion/easing/wave.ts:110 (wave)
- scenario: Build a wave over `x` for a mix with numeric `x` and `y`, then cue `{...original, wave: {...options, depth: {y: 2}}}` using the documented wave-copy field. Its sampler writes `y`, but its public `writes` still contains only `x`, so the mix drops the new contribution.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: copy uses a new sampling plan and original channel metadata
- confidence: sure

## An optional wave depth of undefined writes NaN
- where: src/values/motion/easing/wave.ts:73 (planOf)
- scenario: `wave(1000, {depth: {x: maybeDepth}})` accepts a `number | undefined` for the optional depth. When `maybeDepth` is undefined the plan still declares `x` and multiplies undefined by the wave value, producing NaN even at phase 0. An absent depth should leave the channel unwritten.
- evidence: read
- severity: medium
- size: line
- cause: optional property cast to a number without filtering
- confidence: sure

## An inherited object property passes as a named easing
- where: src/values/motion/easing/easing.ts:228 (curve)
- scenario: A JavaScript caller passes an easing name from configuration as `"toString"`. The lookup returns `Object.prototype.toString` as the curve instead of throwing the intended unknown-easing error. Sampling a tween with it produces NaN when its string result is used as progress.
- evidence: read
- severity: low
- size: line
- cause: named easing lookup includes inherited properties
- confidence: sure

## A steep continuous linear easing is treated as a jump during retargeting
- where: src/values/motion/easing/easing.ts:123 (startSlope)
- scenario: A retarget uses `{linear: [0, [0.5, 0.00025], 1]}` on its first segment. The curve begins continuously with a finite slope of 2000. The probe returns `0.002`, classifies it as a jump and returns infinity, so the retarget skips the bend that preserves its incoming velocity even though the authored points give an exact finite slope.
- evidence: read
- severity: low
- size: function
- cause: value threshold used in place of the authored segment slope
- confidence: sure

## A function patch reports motion on the first frame of an end freeze
- where: src/values/motion/easing/velocity.ts:89 (fnRead)
- scenario: A 1000 ms function patch moves with constant nonzero velocity and is cued with `freeze: 'after'`. With no stagger, a read at exactly 1000 ms sees the voice in its frozen state but returns the patch's full rate because `shownAt(1000)` equals the raw time. A read just past 1000 ms returns zero, although both readings are at the held endpoint.
- evidence: read
- severity: medium
- size: line
- cause: freeze detection relies on elapsed time being changed by clamping
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts
<!-- done: 13 findings, files read: 5 -->
