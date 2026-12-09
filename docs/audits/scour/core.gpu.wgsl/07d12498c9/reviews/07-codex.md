## An empty stock vector can invalidate a kernel that folds other channels
- where: src/gpu/wgsl/channels.ts:179 (ruleOf)
- scenario: Add a `vec(0, sum())` channel to a GPU mix alongside an animated scalar. Empty vectors are supported by the vector constructor and exercised as members in the fold tests. The stock rule advertises zero axes as GPU-compatible, so even the empty channel's rest generates `array<f32, 0>`, which WGSL rejects. The scalar's kernel should still compile.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty vector admitted as a WGSL array
- confidence: sure

## Step easing can miss an exact jump at an integer millisecond
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Tween from 0 to 100 over 1000 ms with `ease: { steps: 100 }`. At 530 ms the CPU floors `0.53 * 100` to 53, while f32 rounds the progress to about 0.5299999714 and the product to about 52.999996, so the shader returns step 52. The result is a whole step behind on the boundary.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/closed.ts, src/gpu/runners/keys.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: normalized progress is rounded before selecting a discontinuous step
- confidence: sure

## Hard mix can turn complementary channels black at the threshold
- where: src/gpu/wgsl/over.ts:85 (blits_axis)
- scenario: Use the documented `blits_lay` helper with the hard-mix tag, a linear base component of 0.1 and a fully opaque layer component of 0.9. The CPU hard-mix rule tests their sum against 1 and returns 1. In the shader, subtracting the packed 0.9 from 1 gives about 0.100000024, which exceeds the packed 0.1 and makes that component 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: threshold comparison subtracts from a rounded layer component
- confidence: sure

## A staggered loop can sample the end of a pass at the subject's start
- where: src/gpu/wgsl/timing.ts:60 (blits_clock)
- scenario: Run looping keys with a duration of `1000 / 60` ms and stagger a subject by 2000 ms. At mix time 2000 ms the row has pass base 119, and its packed start and the subject's shifted clock are both about -1983.333374. Dividing by the packed duration of about 16.66666603 and flooring gives -120. The resulting phase is nearly 1 and the pass index is -1, although the CPU's elapsed time is exactly zero and it reads the first key in pass 0.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts
- size: function
- cause: subject start reconstructed from the rounded pass stride
- confidence: sure

## Ordered color roles skip gamut clipping between members
- where: src/gpu/wgsl/channels.ts:65 (roleLerpWgsl)
- scenario: Cue three equally weighted keys voices in one role on `ink(overlay())`, in order with opaque red, yellow and black. The CPU blends red and yellow along the hue arc, clips the out-of-gamut orange to linear sRGB when it makes the intermediate stack layer, and uses that clipped color when blending toward black. The GPU retains the out-of-gamut midpoint in the role accumulator, blends it toward black, and clips only the finished layer. The dark orange layer differs even though all three authored colors are ordinary sRGB.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: function
- cause: ordered role interpolation keeps an unclipped OKLab accumulator between members
- confidence: sure

## GPU glides can miss the settle threshold at release
- where: src/gpu/wgsl/closed.ts:61 (blits_closed_coast), src/gpu/wgsl/closed.ts:90 (blits_closed_bound)
- scenario: Release a glide from 10 at velocity 0.1 with `ms: 200` and `settle: 0.1`. Its target is 10.02 and the CPU settles at once because the original speed is at the threshold and the remaining distance is below it. The shader derives speed from the packed target minus the release position, producing about 0.1000023, so it initially shows 10 and continues coasting. The same error occurs on the bounded coast branch when the target is inside the bounds.
- evidence: read
- severity: low
- fix:
- size: line
- cause: velocity reconstructed from rounded endpoints despite the row carrying the release velocity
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
