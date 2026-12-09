## A staggered loop can wrap early at an ordinary pass boundary
- where: src/gpu/row-clock.ts:47 (rowClock)
- scenario: Play a 1000 ms looping phase ramp with a subject delayed by 100 ms. At a mix time of 1099.999999 ms relative to cue, the CPU gives that subject pass 0 and phase almost 1. The GPU row packs the rebased clock 99.999999 as f32 100, then subtracts the subject's 100 ms delay in the kernel, producing pass 1 and phase 0 a frame early. A fractional host timestamp can land on this side of an otherwise exact boundary.
- evidence: read
- severity: low
- fix: src/gpu/columns.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: rounding before subtracting the subject delay erases the side of the seam
- confidence: sure

## Weight signals lose their prior sample time when a channel falls back to the CPU
- where: src/gpu/reads.ts:232 (Reads.resume)
- scenario: Fold a shader voice with a weight based on setting.dt on the GPU at 16 ms and 32 ms without probing it on the CPU. At 48 ms cue a CPU-only patch on the same channel and probe the subject on the CPU. The new CPU record counts from the original voice start and gives the signal 48 ms. It should count from the last sample at 32 ms and give 16 ms. Reads.resume imports a CPU probe when folding returns to the GPU, but the prior GPU sample never reaches the CPU record on fallback.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts, src/engine/voice/records/held.ts
- size: design
- cause: sample timing is carried across the engine boundary in only one direction
- confidence: sure

## Frames that never fold a voice still advance its weight signal's sample clock
- where: src/gpu/reads.ts:267 (Reads.readAlike), src/gpu/reads.ts:344 (Reads.readApart)
- scenario: Register subjects, cue a first shader voice with the dt-based gap signal from test/gpu/signals.gpu.ts, and request its channel at 16 ms while the kernel is compiling and there is no stand-in. No channel is returned, but Reads.read has already stored a sample at 16 ms. Once compilation completes, request the channel at 32 ms. The first actual GPU fold supplies dt of 16 ms, though the subject's first usable sample should count 32 ms from its origin. The same early mutation occurs for a staggered voice.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: candidate evaluation commits sample timing before kernel selection and submission
- confidence: sure

## Subject uploads replace inherited numeric fields with zero
- where: src/gpu/buffers.ts:57 (Buffers.subjects)
- scenario: Register a subject class with a numeric index signature, an own numeric field rawX, and a pure prototype getter x that returns rawX. Use gpuOf(m).subjects(cells, (cell) => cell) and a shader declaring x whose CPU at reads cell.x. At rawX = 12 the CPU reads 12, but the GPU upload writes zero because x is inherited. The documented field lookup should read x by name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: own-property check excludes declared prototype accessors
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 4 findings, files read: 6 -->
