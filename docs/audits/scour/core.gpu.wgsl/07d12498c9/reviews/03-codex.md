## Free blend folds discard tagged color poses
- where: src/gpu/wgsl/channels.ts:230 (blended)
- scenario: Take a red pose from a color(add()) mix and use that four-number pose at both ends of a keys track on another color(add()) channel. At the first stop the CPU folds its red linear component into the destination. The shader reads the add tag (-3) as coverage, skips the contribution and leaves the base color unchanged.
- evidence: read
- severity: medium
- size: function
- cause: fold only accepts premultiplied contributions
- confidence: sure

## Free blend keyframe interpolation treats a pose tag as coverage
- where: src/gpu/wgsl/channels.ts:196 (travel)
- scenario: Interpolate a tagged red color(add()) pose and an ordinary opaque blue contribution in a color(add()) keys segment. The CPU converts the red pose to opaque OKLab before interpolation. The GPU interpolates the raw red component and the -3 tag, leaving negative coverage at the midpoint and dropping the result.
- evidence: read
- severity: medium
- size: function
- cause: lerp skips the CPU pose-to-color conversion
- confidence: sure

## Reversing antipodal angle alternatives can flip the GPU result by half a turn
- where: src/gpu/wgsl/channels.ts:122 (ruleOf)
- scenario: Cue 225 degrees then 45 degrees at equal positive weights in one role. The CPU detects cancellation and averages their representatives from zero (-135 and 45), giving -45 degrees. The GPU walks from 225 toward 45 by -180 and gives 135 degrees. The two-member role passes eligibility.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/kernel.ts
- size: design
- cause: pairwise shortest-path lerp skips circular cancellation
- confidence: sure

## Two moderate contributions overflow a high-power norm on the GPU
- where: src/gpu/wgsl/channels.ts:166 (ruleOf)
- scenario: Fold two full-weight values of 100 into norm({ power: 20 }). The CPU returns 100 times the twentieth root of 2, about 103.53. Each twentieth power is 1e40, which overflows f32 before the shader can take the root, producing a nonfinite result.
- evidence: read
- severity: medium
- size: function
- cause: powers are evaluated before rescaling
- confidence: sure

## A staggered subject can wrap into its next pass before the boundary
- where: src/gpu/wgsl/timing.ts:57 (blits_clock)
- scenario: On a looping 1000 ms keys patch, sample when delay-zero raw time is 1000 ms and a subject's stagger is 0.00001 ms. The row rebases at 1000 ms. The shader floors the subject's negative relative time to pass -1, but its remainder rounds to 1000 in f32 and the correction advances the pass again. It samples phase zero while the CPU still samples the previous pass near phase one, flipping a looping ramp from almost its last value to its first.
- evidence: read
- severity: low
- size: function
- cause: rounded remainder overrides the quotient at the pass seam
- confidence: sure

## A 100-step easing can advance a full step early at 29 percent
- where: src/gpu/wgsl/easing.ts:67 (blits_ease)
- scenario: Sample a linear numeric keys segment eased with { steps: 100 } at 290 ms into a 1000 ms pass. On the CPU, 0.29 times 100 rounds just below 29 and the curve yields 0.28. In f32, the multiplication rounds to 29 and the curve yields 0.29.
- evidence: read
- severity: low
- size: design
- cause: f32 rounds a product across the step threshold
- confidence: sure

## A nearly critical overdamped spring can divide by zero
- where: src/gpu/wgsl/closed.ts:44 (blits_closed_over)
- scenario: Cue a scalar spring from 0 to 1 with unit mass and stiffness and damping 2.0000000000000004. The CPU selects OVER with two distinct roots near -1. Both roots round to -1 in the packed law, so the GPU divides by zero and the sampled position can become nonfinite or snap to the target instead of following the spring.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts
- size: function
- cause: packed roots collapse to the same f32 value
- confidence: sure

## Near-opposite hues can interpolate around opposite sides of the wheel
- where: src/gpu/wgsl/lch.ts:35 (blits_lerp_lch)
- scenario: Interpolate fully covered OKLab values with (a,b) of (0.1, 0.1) and (-0.1, -0.0999999999) on a hue-rounding blend channel. The CPU difference is just below -π and wraps to a positive turn. The packed GPU values are exactly antipodal and their computed difference can equal the f32 -π threshold, keeping a negative turn. At the midpoint the hues can be nearly 180 degrees apart.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: design
- cause: f32 packing loses which side of the antipodal seam the endpoint occupies
- confidence: likely

## Hard mix can round a component across its binary threshold
- where: src/gpu/wgsl/over.ts:93 (blits_axis)
- scenario: Lay a full-opacity hardMix layer whose linear component is the f32 value 0.4999999701976776 over linear 0.5 using the exported shader helper. The CPU hardMix rule's sum of the same inputs is below 1 and returns 0. The f32 sum rounds to 1 and the shader returns 1.
- evidence: read
- severity: low
- size: line
- cause: rounding the sum before a discontinuous comparison
- confidence: sure

## A full-weight minimum can round a small positive limit down to zero
- where: src/gpu/wgsl/channels.ts:150 (ruleOf)
- scenario: Use min({ bounds: [0, 1e9] }) with a single full-weight contribution of 1. The CPU returns 1. The shader rounds 1 - 1e9 to -1e9 and then adds the rest back, producing 0 for a fully weighted contribution.
- evidence: read
- severity: low
- size: line
- cause: cancellation while interpolating from the rest
- confidence: sure

## Bézier inversion can accept an inaccurate parameter near a flat time coordinate
- where: src/gpu/wgsl/easing.ts:24 (blits_bezier)
- scenario: Use { bezier: [0, 1, 0, 1] } for a keys segment and sample at phase 0.0000005. Its time coordinate is t cubed. The shader accepts its initial t of about 0.0000005 because the absolute time error is below 1e-6, yielding an eased value near 0.0000015. The CPU falls back to bisection and yields about 0.024.
- evidence: read
- severity: low
- size: function
- cause: absolute time error ignores the curve's local slope
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 11 findings, files read: 7 -->
