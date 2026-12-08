## A short keyframe ramp can be lost when its stop phases round to the same float
- where: src/gpu/runners/keys-pack.ts:60 (keysPack)
- scenario: A numeric track has stops at phases 0, 0.49999999, 0.50000001, and 1 with values 0, 0, 100, and 100 and linear interpolation. At phase 0.5 the CPU returns 50. Both interior phases pack to 0.5, so the GPU search selects the first and returns 0. The original ramp is continuous, so this loses an entire interpolation segment.
- evidence: read
- severity: low
- fix:
- size: function
- cause: distinct stop phases collapse during packing
- confidence: sure

## Keyframe runners retain every distinct generated track layout after mixes are discarded
- where: src/gpu/runners/keys.ts:76 (keysRunner)
- scenario: An editor opens and closes GPU previews with user-generated channel names or combinations of channels. Each new ordered track layout adds a runner containing the names and generated WGSL to the process-wide cache. Closing every preview and dropping all patches leaves every runner reachable, so memory grows with the number of historical layouts.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: design
- cause: unbounded process-wide strong cache
- confidence: sure

## Equivalent vector kits make stock keyframe interpolation fall back to the CPU
- where: src/gpu/runners/keys-pack.ts:34 (keysPack)
- scenario: A library creates a two-stop patch against a kit with `vec(2, sum())` and the host cues it against a separately constructed `vec(2, sum())` of the same kind. Cue accepts the compatible kits and both lerps perform the same arithmetic. Each vector constructor creates its own lerp closure, so the packer reports that the track interpolates by its own lerp and leaves the channel on the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: equivalent stock lerps compared by closure identity
- confidence: sure

## A stock tween from another copy of the same release loses GPU eligibility
- where: src/gpu/runners/motion.ts:69 (motionPack)
- scenario: A dependency with its own copy of blits hands the host a tween made with the default easing. The host recognizes the tween through the shared motion symbol, then asks its own easing registry for the dependency copy's curve closure. The local registry has no entry, so the GPU rejects the tween as function-eased even though the default curve has a GPU representation.
- evidence: read
- severity: low
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: curve metadata is local to the module instance
- confidence: sure

## Large cycle counts erase a wave's starting phase on the GPU
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: A sine wave with depth 1, cycles 16777216, and starting phase 0.25 is read halfway through its pass. The CPU takes the fractional part of 8388608.25 and returns 1. The shader's f32 addition rounds to 8388608 before taking the fractional part and returns 0, even though the input pass phase of 0.5 was exact.
- evidence: read
- severity: low
- fix:
- size: function
- cause: adding the starting offset before reducing the cycle position
- confidence: sure

## Packing can overflow finite values before a weight scales them down
- where: src/gpu/runners/keys-pack.ts:60 (keysPack)
- scenario: A constant keyframe on a sum channel contributes 1e40 with a voice weight of 1e-10. The CPU folds it to the finite, f32-representable result 1e30. The packer converts the stop to infinity before the kernel multiplies by the weight, so the channel cannot produce the CPU result. A square wave with depth 1e40 at its positive plateau and the same weight overflows the same way.
- evidence: read
- severity: low
- fix: src/gpu/runners/wave.ts
- size: function
- cause: finite inputs narrowed to f32 without checking for overflow
- confidence: sure

## A spring just above critical damping packs two identical roots
- where: src/gpu/runners/motion.ts:73 (motionPack)
- scenario: A spring from 0 to 1 with mass 1, stiffness 2.25 and damping 3.000000000000001 selects the overdamped law. The CPU roots lie on either side of -1.5 about 3.2e-8 away, so the CPU has distinct roots and evaluates a finite trajectory. The packed roots both become -1.5, and the WGSL overdamped solver divides by their zero difference instead of drawing the trajectory.
- evidence: read
- severity: low
- fix:
- size: function
- cause: distinct law roots collapse during packing
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 7 findings, files read: 4 -->
