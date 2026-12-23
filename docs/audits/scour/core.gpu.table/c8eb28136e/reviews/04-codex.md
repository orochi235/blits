## Turning a held voice backward can leave its GPU weight signal counting from a future start
- where: src/gpu/reads.ts:385 (Reads.readApart)
- scenario: Start with the backward-fade case in test/gpu-reads-dt.test.ts, where a subject delayed by 20 ms shows at mix time 10 and its first weight read receives dt = -10. Turn the voice's rate negative and read again at the same mix time. The GPU retains the future step origin because the subject already has a step and its last probe is not earlier than now. CPU prime applies heldBack again to a future step in this case and counts from now, giving dt = 0.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: function
- cause: held-clock correction runs only on first read
- confidence: likely

## A stagger can snap a GPU subject to the next pass while the CPU still shows the previous one
- where: src/gpu/row-clock.ts:33 (rowClock)
- scenario: Use the looping staggered GPU setup from test/gpu/stagger.gpu.ts with a 1000 ms patch and a subject delayed by 1000.00001 ms. At raw time 2000 ms the CPU sees 999.99999 ms, pass 0, near phase 1. The table uses 2000 ms as the row origin. The shader subtracts the subject delay and rounds the compensated result to -1000 in f32 before classifying it, yielding pass 1 and phase 0. The delay correction survives in storage but is lost at that subtraction. A patch with different first and last values visibly jumps a frame early.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: pass classification rounds away the residual delay
- confidence: sure

## An older CPU record overwrites the restored GPU signal clock after a seek
- where: src/gpu/reads.ts:298 (Reads.resume)
- scenario: Cue the stateless looping shader from test/gpu/signals.gpu.ts with a dt-based weight and enable tape history. Probe a registered subject on the CPU at mix time 10, then fold it only on the GPU at 20 and 40. Seek back to 35 and read the GPU first. Reads.back preserves the GPU step origin of 20 and clears its probe time. CPU restoration also clears the probe time but has the older step origin of 0. Reads.resume treats the missing GPU probe time as sufficient evidence that the CPU sample is newer and replaces the restored GPU origin. The signal receives dt = 35 instead of 15.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: function
- cause: missing probe timestamp treated as proof of a newer CPU sample
- confidence: sure

## Files read

src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 3 findings, files read: 4 -->
