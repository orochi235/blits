## Keyframe eligibility accepts a custom channel lerp that the shader never runs
- where: src/gpu/runners/keys-pack.ts:28 (sameLerp)
- scenario: Customize a stock sum channel's lerp to interpolate with u², then cue keys from 0 to 100 on that channel. At phase 0.5 the CPU reads 25. The packer accepts both inherited lerp and an explicit reference to the mix channel's lerp, even when stockLerp is false, so the GPU reads 50.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: identity checks precede the stock-lerp check
- confidence: sure

## Fractional square and saw waves can land on the wrong side of a jump
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: A square wave with cycles 2.8, phase 0.1 and depth 1 reads -1 halfway through a pass on the CPU because its cycle position is 1.5. The GPU rounds cycles down before extracting the fractional part, then adds the packed start and gets a position below 0.5, so it reads +1. The initial-phase check accepts this wave because the start itself stays in the same half-cycle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: discontinuity check covers only the start offset
- confidence: sure

## Packing linear easings can collapse distinct knots and move a sharp transition
- where: src/gpu/runners/keys-pack.ts:84 (keysPack)
- scenario: Use ease { linear: [0, [0, 0.5], [1, 0.50000001], 1] } on a 1000 ms keyframe segment or tween from 0 to 100 to author a short ramp. At 500 ms the CPU hits only the first middle knot and reads 0. Both packers round the knot inputs to 0.5, so the shader's exact-match scan picks the last coincident knot and reads 100.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts
- size: function
- cause: easing knots are narrowed without checking for collisions
- confidence: sure

## Each new tween curve length leaves a runner in a long-lived mix's cache
- where: src/gpu/runners/motion.ts:27 (motionRunner)
- scenario: A long-lived GPU mix in a curve editor replaces a preview tween on the same channel as the author adds control points to its linear easing. Each distinct point count creates a new runner keyed by the buffer's final offset. Dropping the old tween and evicting its compiled kernel leave the old runner and its generated shader body in the per-lookup map for the lifetime of the mix.
- evidence: read
- severity: low
- fix:
- size: design
- cause: a data-dependent offset is part of a permanent runner key
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 4 findings, files read: 4 -->
