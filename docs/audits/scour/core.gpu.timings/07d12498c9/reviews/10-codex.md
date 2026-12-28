## A doubled linear easing point can jump early on the GPU
- where: src/gpu/strays.ts:42 (pointsStray)
- scenario: Use `{ linear: [[0, 0], [0, 0.7], [1, 0.7], [1, 1]] }` on a 1024 ms tween and seek to `1024 * Math.fround(0.7)` ms. The same exactly representable phase is below the authored breakpoint on the CPU and equal to the packed breakpoint on the GPU. The GPU takes the high plateau while the CPU takes the low one. Both nonvertical segments are flat, so eligibility accepts the shifted jump.
- evidence: read
- severity: low
- size: function
- cause: shifted discontinuities skipped
- confidence: sure

## Two held angles can cross the signed cut at a weight the facing check never tries
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Two constant keys patches in one role hold 169.999999° and −150°, with weights 0.75 and 0.25. The CPU mean lies just below +180°. The first stop packs to 170° and the GPU role mean hits +180°, which its fold wraps to −180°. The three checked weight pairs all stay away from this crossing and leave the channel on the GPU.
- evidence: read
- severity: medium
- size: function
- cause: finite weight samples miss a wrap boundary
- confidence: sure

## The facing check reads folded ink stops as transparent colors
- where: src/gpu/facing.ts:56 (huesPart)
- scenario: Hold the folded additive pose `[0.2, 0.4, 0.1, -3]` from the color GPU tests in one keys voice on `ink(add())`. In a second voice in the same role, hold an opaque OKLab color on either side of the first pose's converted antipode, with the perturbations small enough to pack identically. CPU role travel converts the folded pose through `asColor` and takes opposite directions in the two cases. The GPU also converts the pose but receives the same packed inputs in both cases. Eligibility reads the negative mode tag as coverage and sees zero hue separation in both cases, so at least one pair turns the wrong way on the GPU.
- evidence: read
- severity: low
- size: line
- cause: mode tag treated as coverage
- confidence: sure

## Staged level buffers survive a seek that permanently abandons their cue
- where: src/gpu/timings.ts:306 (pruneSent)
- scenario: Use the named stagger and 40,000 registered subjects from the codes GPU test in a mix with history. Cue a staggered voice, seek back before its cue, and cue a replacement to cut off that future. Stage allocated a buffer for the first voice, but parking changes its state to pending and abandoning its cue settles its promises without setting its state to done. Once placement removes the block, pruning also falls back to the same Levels key. Repeating the edit retains a voice and a codes buffer per abandoned cue until relist or close.
- evidence: read
- severity: medium
- size: function
- cause: parked voices that are over bypass buffer eviction
- confidence: sure

## A twin mismatch can stay silent while a paused mix keeps folding new inputs
- where: src/gpu/twins.ts:175 (Twins.before)
- scenario: Pause a mix at rate zero and fold a shader whose WGSL writes 2 while its JS writes 1. Let readback finish, then change its positive level signal and fold again while paused. Each fold still disagrees, but the first failed sample records the sampled mix time and every refold at that same time skips the runner. A paused shader preview can keep showing the mismatch indefinitely without a warning.
- evidence: read
- severity: low
- size: design
- cause: retry suppression keys on mix time alone
- confidence: sure

## Opposite shader errors can pass both runners' twin checks
- where: src/gpu/twins.ts:113 (compareMapped)
- scenario: Cue two shader patches in separate roles that sum into one channel. Both JS callbacks return 2, while their shaders return 1 and 3 respectively. With both at full weight the CPU and GPU folds both produce 4, so the shared comparison permanently completes both runner checks. Drop either voice and the surviving runner produces a persistent discrepancy that the completed check never revisits.
- evidence: read
- severity: low
- size: design
- cause: aggregate agreement is cached as per-runner agreement
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/levels.ts
src/gpu/origins.ts
src/gpu/strays.ts
src/gpu/timings.ts
src/gpu/twins.ts

<!-- done: 6 findings, files read: 6 -->
