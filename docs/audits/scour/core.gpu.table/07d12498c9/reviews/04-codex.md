## A staggered subject can show the previous pass at an exact loop boundary
- where: src/gpu/row-clock.ts:38 (rowClock)
- scenario: Cue a named looping shader patch of duration 100 ms with stagger delays 0 and 1024.3 ms. At voice time 1124.3 ms the delayed subject has elapsed time exactly 100 ms on the CPU, so it is at pass 1, phase 0. The GPU row uses B = 1100, rounds 24.3 and 1024.3 separately, and subtracts them to get -1000.0000610351562. The shader gives pass 0 and phase near 1, making an ordinary looping sawtooth jump a frame late.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: independent f32 rounding of clock and delay moves the subtraction across a loop seam
- confidence: sure

## A compile-only evaluation advances the weight signal's sample clock
- where: src/gpu/reads.ts:214 (Reads.read)
- scenario: Cue the first GPU shader on a mix at time 0 with weight `(_, s) => Math.min(1, s.dt / 100)`. Ask for its GPU channel at 20 ms while its first pipeline is compiling and no stand-in exists. The side returns no channel, but the read stamps 20 ms into the voice's sample history. If no CPU probe occurs and the first fold succeeds at 50 ms, its weight is 0.3 from the discarded read. Its first sample should count from the voice's start and weigh 0.5.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: sample timestamps are committed before a kernel is selected and a fold succeeds
- confidence: sure

## A CPU fallback loses the weight signal's last GPU sample
- where: src/gpu/reads.ts:267 (Reads.readAlike)
- scenario: Fold a looping shader with weight `(_, s) => Math.min(1, s.dt / 100)` on the GPU at 40 and 60 ms without probing on the CPU. At 80 ms cue a CPU-only patch that writes the same channel, then probe when the GPU channel becomes unavailable. The CPU starts with a fresh record and gives the signal a dt of 80 ms from the cue, producing weight 0.8. With continuous sampling the gap should be 20 ms and the weight 0.2.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/engine/voice/records/held.ts
- size: design
- cause: GPU sample history stays private to Reads when CPU records take over
- confidence: sure

## A lost device keeps the last uploaded subject list alive
- where: src/gpu/buffers.ts:62 (Buffers.subjects)
- scenario: Register a list of scene objects, fold once, then lose the device while keeping the mix and its GPU side alive. The loss handler releases the side's subject list and disables folding, but the buffer cache still holds the uploaded list and bind group. Dropping the host's scene references cannot release the registered objects through this path until the host separately calls close or drops the GPU side.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: device-loss teardown bypasses the buffer cache reset
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 4 findings, files read: 6 -->
