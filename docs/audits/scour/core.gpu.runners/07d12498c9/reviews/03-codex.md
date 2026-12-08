## A large linear easing can throw while packing keyframes
- where: src/gpu/runners/keys-pack.ts:53 (keysPack)
- scenario: Use a sampled linear easing with 100,000 points on the second stop of a numeric track. The curve can be built and read on the CPU, but packing its 200,000-number tail as arguments to Array.push can throw a RangeError on engines with a lower argument limit, before GPU buffer eligibility is checked.
- evidence: read
- severity: low
- fix:
- size: line
- cause: spreading an unbounded curve tail into a function call
- confidence: sure

## Packing stop phases can advance a sharp keyframe transition
- where: src/gpu/runners/keys-pack.ts:60 (keysPack)
- scenario: Give a scalar track stops at 0, 0.50000001, and 0.50000002 with values 0, 0, and 1. At phase 0.5 the CPU is still on the flat segment at 0, but both later stops round to 0.5 in the buffer, so the GPU takes the last stop and returns 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: narrowing stop phases without detecting distinct stops that collapse
- confidence: sure

## Retired mixes leave their generated runners in process-wide caches
- where: src/gpu/runners/keys.ts:76 (keysRunner)
- scenario: Repeatedly create, run, and dispose mixes built from user-defined schemas with distinct valid channel names or track combinations. Each schema adds runner WGSL and channel metadata to the strong module-level cache in runner.ts. Disposing the GPU side and dropping the mix leaves those entries reachable indefinitely. Wave and motion runners also key this cache by caller-provided channel names.
- evidence: read
- severity: medium
- fix: src/gpu/runner.ts
- size: design
- cause: unbounded module-level cache keyed by user-controlled schemas
- confidence: sure

## A nearly critically damped spring can divide by zero on the GPU
- where: src/gpu/runners/motion.ts:73 (motionPack)
- scenario: Cue a spring from 0 to 1 with stiffness and mass 1 and damping 2.0000000000000004. The CPU selects the overdamped law and computes two distinct roots around -1. Both round to -1 when packed to f32, so the GPU's overdamped solver divides by zero in the coefficient calculation instead of producing a finite trajectory.
- evidence: read
- severity: low
- fix:
- size: function
- cause: narrowing overdamped roots without checking that they remain distinct
- confidence: sure

## Packing the wave offset can flip a square wave at its starting frame
- where: src/gpu/runners/wave.ts:36 (wavePack)
- scenario: Start a square wave with phase 0.49999999, depth 1, and rest 0. At voice phase 0 the CPU returns +1 because the offset is below the half-cycle boundary. The packed offset rounds to 0.5 and the GPU returns -1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounding the offset across a discontinuity
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 5 findings, files read: 4 -->
