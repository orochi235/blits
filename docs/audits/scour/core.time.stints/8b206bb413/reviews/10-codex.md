## A spill can move a child the custom fit already skipped immediately
- where: src/engine/time/fit.ts:366 (settle)
- scenario: Give a strong 100 ms span a required 200 ms child and a weak child with an earliest start of 80 ms. Have its custom fit skip the weak child with `jump: 'now'`. The required child still overruns, so the instant spill overwrites the weak child's jump with `'floor'` and delays its final frame until 80 ms. The spill should leave the explicit placement of the already skipped child in force.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: spill overwrites existing jump
- confidence: sure

## Restoring a second sleep can undo an earlier wake
- where: src/engine/time/stints.ts:453 (undozed)
- scenario: Change a voice's rate during sleep at mix time 100 and sync so it wakes at 200. Pause the mix at 200, let it sleep again, change the rate again, and sync while paused. Both batches now have a wake time of 200. Restore controls from the second sleep before its wake. The backward scan restores the first batch's `asleep` snapshot too, moving its recorded clock change back to 100. The first wake had already happened in those controls and should remain dated at 200.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: undo uses wake timestamp without the sleep's stint boundary
- confidence: sure

## Conclude tells the next strategy that an unskippable child was skipped
- where: src/engine/time/fit.ts:278 (conclude)
- scenario: Use `pipe(conclude(), customFit)` on a 100 ms span holding a 200 ms nested span and a patch voice. The nested span cannot be skipped, so the layout still overruns and the pipeline calls `customFit`. It receives `skip: true` for the nested span and can omit it from further fitting even though it still plays in full. The intermediate plan should expose the same skip decision that layout uses.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: conclude marks every claim skipped
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 3 findings, files read: 5 -->
