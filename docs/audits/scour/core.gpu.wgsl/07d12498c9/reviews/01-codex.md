## Free blend folds discard reusable folded poses
- where: src/gpu/wgsl/channels.ts:230 (blended)
- scenario: Use the four-number pose from a color(add()) mix as a single held keys value in another color(add()) mix → the GPU interprets its -3 tag as coverage and drops the contribution, while CPU foldInto recognizes the tag and adds the weighted RGB channels.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: free blend fold implements only the premultiplied OKLab input branch
- confidence: sure

## Free blend interpolation mixes mode tags into coverage
- where: src/gpu/wgsl/channels.ts:201 (travel)
- scenario: Interpolate a packed color(add()) pose with tag -3 into an opaque OKLab color at the midpoint of a two-stop track → GPU straight interpolation produces coverage -1 and the voice adds nothing. CPU lerp converts the tagged pose to an opaque OKLab color before blending the endpoints.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing tagged-endpoint conversion before interpolation
- confidence: sure

## Opposite angles in a two-member role can rotate half a turn away from the CPU result
- where: src/gpu/wgsl/channels.ts:122 (ruleOf)
- scenario: Cue two equally weighted constant keys voices into one angle role, first 270 degrees and then 90 degrees → GPU interpolation takes a -180 degree delta and lands on 180, while CPU meanTurn detects cancellation and averages -90 and 90 to zero. Both voices pass GPU eligibility with only two role members.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/kernel.ts
- size: function
- cause: role interpolation uses the keyframe arc instead of the mean direction's cancellation rule
- confidence: sure

## A valid high norm power overflows even when the result fits in f32
- where: src/gpu/wgsl/channels.ts:166 (ruleOf)
- scenario: Fold two full-weight values of 2 into norm({ power: 128 }) → each 2 to the 128th power already exceeds f32 and the GPU cannot produce the CPU result of about 2.011.
- evidence: read
- severity: low
- fix:
- size: function
- cause: exponentiates unscaled contributions
- confidence: sure

## Very small positive angle turns are accepted as zero in WGSL
- where: src/gpu/wgsl/channels.ts:116 (ruleOf)
- scenario: Use angle({ turn: 1e-50 }) in a GPU mix with a held zero key → the turn passes literal validation but materializes as zero in f32, so even folding zero divides by zero. The CPU folds the same input to zero.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/literal.ts
- size: line
- cause: angle transport checks overflow but accepts underflow of a divisor
- confidence: sure

## Flat-start bezier curves can visibly stick to their origin
- where: src/gpu/wgsl/easing.ts:24 (blits_bezier)
- scenario: Sample bezier [0, 1, 0, 1] at normalized time 0.0000005 → GPU accepts its initial guess t = u because its x error is below 1e-6 and returns roughly 0.0000015. CPU rejects that guess and bisects to t near 0.00794, returning about 0.0236 of the output range.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absolute residual early exit on a near-zero derivative
- confidence: sure

## A completed tween can lose a representable target to intermediate overflow
- where: src/gpu/wgsl/closed.ts:140 (closedWgsl)
- scenario: A tween from 2e38 to -2e38 reaches its end → both endpoints fit in f32 but subtracting them overflows, and the WGSL still multiplies the overflowing difference by zero. CPU between returns -2e38 directly once the remaining share is zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing zero-share endpoint branch
- confidence: sure

## Staggered shaders with an infinite duration receive an invalid phase
- where: src/gpu/wgsl/timing.ts:50 (blits_clock)
- scenario: Run shaderPatch(Infinity, ...) with a named stagger and write phase or pass_index to a channel → CPU returns phase and pass zero at a positive elapsed time. GPU rowClock forms its base as Infinity times zero and blits_clock also lets the infinite duration enter its modulo calculation, so the shader cannot rely on the CPU clock result.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts
- size: function
- cause: infinite duration treated as an ordinary positive pass length
- confidence: sure

## The exported compositing helpers can duplicate a generated WGSL function
- where: src/gpu/wgsl/over.ts:17 (OVER_WGSL)
- scenario: Give a shaderPatch the public OVER_WGSL string as its helpers so it can composite a pose, then run it in a GPU mix with a color(add()) channel → the kernel includes blits_linear once from the blend rule and again inside OVER_WGSL. Its whole-string deduplication leaves both definitions, so the combined module fails shader validation.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts, src/gpu/wgsl/channels.ts
- size: function
- cause: one helper declaration is embedded in two independently included source blocks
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
