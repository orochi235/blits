## A high-power norm overflows on ordinary finite contributions
- where: src/gpu/wgsl/channels.ts:166 (ruleOf)
- scenario: Fold two unit-weight values of 1000 into norm({ power: 16 }). The second fold computes 1000^16, beyond f32 range, although the expected result is about 1044 and fits in f32. The same intermediate can underflow for small inputs, making two nonzero contributions vanish.
- evidence: read
- severity: medium
- size: function
- cause: unscaled intermediate powers
- confidence: sure

## GPU color folds drop keyframes containing an already-folded color
- where: src/gpu/wgsl/channels.ts:230 (blended)
- scenario: Use a pose produced by color(add()) as a four-number keyframe value for another color(add()) channel. Its fourth entry is the negative add tag. The GPU key pack accepts it, but the shader treats the tag as nonpositive coverage and skips the whole layer. The CPU's foldInto uses the tagged RGB directly, so a visible red contribution disappears on the GPU. Interpolating tagged stops also bypasses the CPU's asColor conversion.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys-pack.ts if handled by falling back for tagged stops
- size: function
- cause: missing tagged color path
- confidence: sure

## A tween can jump off its starting value on its release frame
- where: src/gpu/wgsl/closed.ts:140 (closedWgsl)
- scenario: Tween a sum channel from 1 to 100000000 with linear easing. At release the GPU subtracts the goal from 1, rounding the difference to -100000000 in f32, then adds back the goal and can return 0. The CPU returns 1. Both original endpoints fit in f32.
- evidence: read
- severity: low
- size: line
- cause: cancellation in endpoint reconstruction
- confidence: sure

## A staggered subject can switch passes before its clock reaches the seam
- where: src/gpu/wgsl/timing.ts:57 (blits_clock)
- scenario: A looping 100 ms keys ramp runs at raw time 100 ms for a subject delayed by 0.000001 ms. Relative to the second pass, e is -0.000001 and q is -1. The computed remainder rounds to 100, so the correction moves to the second pass at phase 0. The CPU is still at the end of the first pass. The ramp can jump from almost 100 to 0 a sample early.
- evidence: read
- severity: low
- size: function
- cause: rounded remainder changes the pass
- confidence: sure

## A flat-start Bézier can skip its initial rise on the GPU
- where: src/gpu/wgsl/easing.ts:24 (blits_bezier)
- scenario: Evaluate bezier [0, 1/3, 0, 2/3] at u = 0.0000005, which is 0.005 ms into a 10-second tween. Its x coordinate is t³ and its y coordinate is t. The shader's initial guess satisfies the 1e-6 x tolerance and returns about 0.0000005. The CPU bisects and returns about 0.00794, almost one percent of the whole value range.
- evidence: read
- severity: low
- size: function
- cause: x residual tolerance ignores flat slope
- confidence: sure

## Step easing can change a frame late at an exact step boundary
- where: src/gpu/wgsl/easing.ts:67 (blits_ease)
- scenario: Use a 100-step jump-end curve in a 100 ms tween. At exactly 53 ms the CPU computes floor(0.53 × 100) = 53. The packed f32 calculation rounds 53 / 100 down and its product by 100 remains below 53, so the GPU emits step 52.
- evidence: read
- severity: low
- size: function
- cause: rounding before a discontinuity
- confidence: sure

## Equal-weight opposite angles can fold to opposite results on CPU and GPU
- where: src/gpu/wgsl/channels.ts:122 (ruleOf)
- scenario: Cue two voices in one role with equal weights of 0.5 on angle(), first -90° and then 90°. The CPU's meanTurn detects cancellation and averages the two angles as measured from rest, returning 0°. The GPU takes the short-way tie as -180° from the first angle, giving -180° at the halfway point and folding that at full weight.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts or src/gpu/eligible.ts for CPU fallback
- size: function
- cause: role interpolation skips antipodal cancellation
- confidence: sure

## A near-critically damped spring can divide by zero on the GPU
- where: src/gpu/wgsl/closed.ts:44 (blits_closed_over)
- scenario: Use stiffness and mass of 1 and damping of 2.0000000000000004, which can arise from calculating critical damping in floating point. The CPU selects the overdamped form with roots about -1 ± 0.000000021. Both pack as -1 in f32. The shader divides by their zero difference, while the CPU still gives a finite trajectory close to the critically damped one.
- evidence: read
- severity: low
- size: function
- cause: rounded characteristic roots coincide
- confidence: sure

## Compositing documentation directs hosts to double-encode sRGB render targets
- where: src/gpu/wgsl/over.ts:6 (OVER_WGSL)
- scenario: Follow the documented encode step in a fragment shader targeting rgba8unorm-srgb. The shader encodes the composited linear value and the render target applies the sRGB transfer again. Linear gray 0.5 lands around byte 223 instead of the expected byte 188. The encode helper is needed when writing encoded values to a target that does not apply the transfer.
- evidence: read
- severity: medium
- size: line
- cause: target format conversion omitted from usage instructions
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 9 findings, files read: 7 -->
