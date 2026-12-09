## Square and saw waves can take the wrong side of a jump on the GPU
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: Run a square wave with cycles 2.8, starting phase 0.1 and depth 1 on a sum channel. Halfway through the patch, the CPU reaches cycle position 1.5 and returns -1. The GPU packs 2.8 as 2.799999952316284, so the fractional product plus the starting phase stays below 0.5 and the runner returns +1. The saw runner likewise returns close to +1 where the CPU returns -1. The initial-phase check accepts both patches.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: design
- cause: discontinuous wave evaluated from rounded cycle parameters
- confidence: sure

## Tween easing point counts accumulate motion runners on a live mix
- where: src/gpu/runners/motion.ts:27 (motionRunner)
- scenario: An editor repeatedly previews a tween on the same channel of a long-lived mix while recording or expanding its piecewise linear easing with additional points. Each previously unseen point count changes the index of the second anchor time and adds an entry to the per-lookup runner map. Finishing the previews and releasing their patches leaves all those entries in the map for the lifetime of the mix.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: design
- cause: curve-dependent offset in an unbounded runner cache key
- confidence: sure

## Radian angle keys can take opposite sides of the half-turn cut at partial weight
- where: src/gpu/runners/keys.ts:44 (track)
- scenario: On angle({ turn: 2 * Math.PI }), cue linear keys from 3 * Math.PI / 4 to -3 * Math.PI / 4 at weight 0.5. Halfway through, the CPU interpolates to Math.PI and wraps to -Math.PI before weighting, yielding a quarter-turn of about -1.571 radians. The runner interpolates between f32 endpoints about 2.356194496 and 3.926990747, whose midpoint rounds just below the GPU's half-turn, so it can yield +1.571 radians. The stop-side protection in the packer only applies to stored stops.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys-pack.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: rounded interpolation chooses the wrap side before weighting
- confidence: likely

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 4 -->
