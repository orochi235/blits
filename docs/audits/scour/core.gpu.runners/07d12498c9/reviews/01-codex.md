## Keyframe packing can reverse the direction of a near-half-turn angle segment

- where: src/gpu/runners/keys-pack.ts:60 (keysPack)
- scenario: On an angle channel with a 360-degree turn, key a segment from 0 to 179.999999 degrees. The CPU takes the positive short way and reads about +90 degrees halfway through. Packing rounds the second stop to 180, so the GPU's short-way lerp takes the negative half-turn and reads −90 degrees. Moving the sample time by one f32 step does not resolve the disagreement.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: shortest-path selection after rounding stop values
- confidence: sure

## A large piecewise-linear easing throws while packing a keys patch

- where: src/gpu/runners/keys-pack.ts:53 (keysPack)
- scenario: Give a two-stop scalar keys patch a piecewise-linear easing sampled at 150,000 points. The CPU builds and evaluates it, and the GPU data would take about 1.2 MB. Appending the curve tail spreads about 300,000 numbers into a single push call, which exceeds V8's argument limit and throws during GPU eligibility. The packer should append the data without a variadic call or leave the patch on the CPU.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded spread into a function call
- confidence: sure

## Stock runner caches retain generated code for every mix layout ever used

- where: src/gpu/runners/keys.ts:74 (keysRunner)
- scenario: An editor repeatedly opens and closes generated mixes whose tracks use distinct channel names. Each set leaves its runner, generated WGSL, and write names in the module-wide strong cache after the mix closes. Wave and motion runners use the same cache. Keys also retains one signature per distinct channel interpolation definition in its own permanent map, so editing an angle channel's turn repeatedly adds entries even with fixed write names.
- evidence: read
- severity: medium
- fix: src/gpu/runner.ts, src/gpu/runners/wave.ts, src/gpu/runners/motion.ts
- size: design
- cause: permanent interning of caller-defined runner keys and signatures
- confidence: sure

## Large keys patches can round a curve offset to the wrong float in the buffer

- where: src/gpu/runners/keys-pack.ts:52 (keysPack)
- scenario: Pack one scalar track with 2,396,747 stops and a piecewise-linear easing only on the second stop. Its curve head starts at float 11 and its tail starts at 16,777,232. The relative offset 16,777,221 rounds to 16,777,220 in the packed f32 buffer. The shader then starts the curve one float early and treats the final stop's value as the first curve coordinate. The payload fits a 128 MiB storage binding.
- evidence: read
- severity: low
- fix:
- size: function
- cause: integer buffer offset stored in f32
- confidence: sure

## A nearly critically damped spring can pack identical overdamped roots

- where: src/gpu/runners/motion.ts:73 (motionPack)
- scenario: Cue a spring from 1 to 0 with stiffness and mass both 1 and damping 2.0000000000000004. The CPU selects the overdamped law with distinct roots near −1 and evaluates a finite stretch. Both roots round to −1 in the upload, so the GPU's overdamped solver divides by zero when it subtracts them. The packer can decline this law when its packed constants collapse.
- evidence: read
- severity: low
- fix:
- size: function
- cause: distinct overdamped roots rounded to the same f32
- confidence: sure

## Rounding a wave's start phase can flip its initial square-wave value

- where: src/gpu/runners/wave.ts:36 (wavePack)
- scenario: Cue a square wave on a scalar sum channel with depth 1, one cycle, and starting phase 0.499999999. At the first frame, the CPU returns +1. The packed starting phase rounds to 0.5, so the GPU returns −1 at voice phase zero. A one-f32-step change around voice phase zero still leaves the CPU on the positive half of the wave.
- evidence: read
- severity: low
- fix:
- size: function
- cause: starting phase rounded across a discontinuity
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 6 findings, files read: 4 -->
