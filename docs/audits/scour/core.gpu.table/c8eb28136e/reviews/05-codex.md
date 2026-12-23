## A seek can replace the GPU weight clock with an unread CPU record
- where: src/gpu/reads.ts:298 (Reads.resume)
- scenario: Probe a subject on the CPU at 10 ms, then fold an eligible stateless voice with a dt-dependent weight on the GPU at 20, 40, and 60 ms. Seek back to 50 ms and fold again. The GPU retains its step at 40 ms and clears its probe stamp. The restored CPU record also has an unset probe stamp, but resume imports its older step because the GPU probe stamp is unset. The weight signal should receive 10 ms, based on the step preserved by the seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unset CPU probe accepted as a newer sample
- confidence: sure

## Paged history retains every GPU weight clock reset in memory
- where: src/gpu/reads.ts:191 (Reads.drop)
- scenario: With a history store and a looping GPU voice weighted by a per-subject signal, repeatedly drop and reuse a registered subject, folding between drops. Each drop appends another sample. The pruning path in read is disabled when a pager exists, and the samples stay in Reads even after their frames page out. A fixed voice and fixed registration can therefore accumulate an unbounded in-memory history of drops.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: drop history is retained outside the pager
- confidence: sure

## A staggered row can wrap one pass early when its subject is a pass behind the row origin
- where: src/gpu/row-clock.ts:39 (rowClock)
- scenario: Fold a looping 1000 ms ramp with delays of 0 and 1200 ms at voice time 2199.99999 ms. The second subject's CPU clock is at 999.99999 ms in pass 0. The GPU row rebases at 2000 ms. After subtracting the delay, the kernel rounds the compensated result of about -1000.00001 to -1000 in f32 before classifying the pass, yielding phase 0 in pass 1 instead of a phase near 1 in pass 0.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/timing.ts
- size: function
- cause: rebased subject clock rounded before pass classification
- confidence: sure

## Files read

src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 3 findings, files read: 4 -->
