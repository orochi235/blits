## An older CPU record replaces the GPU weight clock after a seek back
- where: src/gpu/reads.ts:298 (Reads.resume)
- scenario: Probe a looping GPU voice with a dt-dependent weight on the CPU at 20 ms, then read it only on the GPU at 60 and 100 ms. Seek back to 75 ms with history enabled. Reads.back preserves the 60 ms step and clears its probe timestamp. Reads.resume then imports the older CPU record because the GPU probe timestamp is NaN, so the next weight counts from the CPU record's earlier step instead of reporting dt = 15 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an invalidated probe timestamp is treated as absence of GPU step history
- confidence: sure

## Files read
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 1 findings, files read: 4 -->
