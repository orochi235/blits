## A vector mean skips its custom copier after combining writers
- where: src/engine/fold/mean.ts:108 (foldMean)
- scenario: Give `vec(2, mean())` a `copy` callback that returns a frozen tuple, then fold one writer and two writers. The one-writer result passes through the copier, but the two-writer result is the raw mutable array from the stock vector lerp. The channel's declared copier should apply to both pose results, including copiers that associate metadata with the resulting array.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fresh-array shortcut ignores the channel copier
- confidence: sure

## A shallow copy of an array mean preserves its averaging but loses its pull width
- where: src/engine/fold/mean.ts:52 (mean), src/engine/fold/channels.ts:274 (widen)
- scenario: In the declared array mean pull test in `test/engine/lanes/pull/pull.test.ts`, put `{ ...mean(pair) }` in the kit to customize the channel, following the spread pattern covered for means in `test/engine/fold/channels.test.ts`. The merge callback still identifies the result as a mean, but the new object has no registered width. `pull` reserves one scalar slot instead of two slots per subject and throws as soon as it sees the first pair.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: averaging metadata survives spread while width metadata is keyed to the factory instance
- confidence: sure

## A fixed-step callback that repeatedly fails after a successful tick grows the history log without bound
- where: src/engine/fold/step-batches.ts:63 (beginBatches)
- scenario: Extend the partial-batch throw in `test/engine/history/seek/seek.test.ts` to a patch that throws on the second tick in each 20 ms frame after an initial successful probe. Keep advancing and catching each probe error. The successful tick is logged by `tick`'s finally block, but the exception skips `remember`. The oldest snapshot never advances and the batch array grows for the life of the subject, even with a finite history window.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: retention depends on a checkpoint skipped by a step exception
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/step-batches.ts

<!-- done: 3 findings, files read: 3 -->
