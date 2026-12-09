## Ordered color stacks silently drop layers when GPU capacity is exhausted
- where: src/gpu/wgsl/channels.ts:310 (blended)
- scenario: Use a GPU mix with color(overlay({ layers: 1 })) and cue two opaque colors for the same subject. The second layer is discarded silently on the GPU, while the CPU emits the documented warning outside production so the caller can increase capacity.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts
- size: design
- cause: shader fold skips overflow without a reporting or fallback path
- confidence: sure

## A step easing can advance one step early on the GPU
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Tween a sum channel from 0 to 100 over 1000 ms with ease { steps: 100, jump: 'end' } and sample 290 ms after release. CPU floor((290 / 1000) * 100) is 28 because the f64 product is just below 29. The f32 product rounds to 29, so the GPU shows 29 instead of 28 for that frame.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys-pack.ts, src/gpu/timings.ts
- size: design
- cause: f32 progress and multiplication round across a discontinuity
- confidence: sure

## GPU ordered color roles omit clipping between successive member blends
- where: src/gpu/wgsl/channels.ts:60 (roleLerpWgsl)
- scenario: Cue three equal-weight members in one role on ink(overlay()), writing opaque red, blue and red in that order. On the CPU the first two produce an out-of-gamut OKLCH midpoint, which stacking.lerp immediately clips into a one-layer stack. The third member interpolates from that clipped color after asColor converts it back to OKLab. The GPU keeps the out-of-gamut midpoint in a four-number role accumulator and interpolates from it before clipping once, so the layer has a different hue and chroma.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/kernel.ts
- size: function
- cause: role interpolation bypasses the ordered channel's intermediate layer round trip
- confidence: sure

## Near-critical overdamped springs can jump at release on the GPU
- where: src/gpu/wgsl/closed.ts:50 (blits_closed_over)
- scenario: Release a scalar spring from 0 toward 100 with zero velocity, mass 1, stiffness 100 and damping 20.0000000000001. The two roots remain distinct after packing, so the critical-limit branch is skipped. At release each exponential is 1 and the two f32 terms have magnitudes around 500 million, so their sum is quantized in multiples of 32 and cannot recover the initial displacement of -100. The CPU retains approximately -100 and the spring starts at 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subtracting nearly equal exponential terms with large coefficients
- confidence: sure

## A staggered subject can show a frame before its delay expires
- where: src/gpu/wgsl/timing.ts:129 (blits_take)
- scenario: Cue an endless, non-beginless voice with a constant nonzero contribution and a stagger callback returning subject index times 0.1 ms, without a before fill. At elapsed 0.3 ms, subject 3's delay is 0.30000000000000004 ms, so the CPU still hides it. Both times pack to the same f32 and blits_clock receives zero, so the GPU shows the contribution.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/timings.ts
- size: design
- cause: stagger delay and clock round independently before the visibility comparison
- confidence: sure

## Angle keyframes can take the opposite side of a half-turn on the GPU
- where: src/gpu/wgsl/channels.ts:149 (ruleOf)
- scenario: Set degree-angle keys to 10.000001 and 190. The CPU delta is just below 180 degrees, so the midpoint is about 100 degrees. On the GPU the subtraction rounds to exactly 180 degrees, which short-way wrapping maps to -180, putting the midpoint near -80 degrees.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: function
- cause: the packed segment does not preserve which side of the angle antipode the f64 delta was on
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 6 findings, files read: 7 -->
