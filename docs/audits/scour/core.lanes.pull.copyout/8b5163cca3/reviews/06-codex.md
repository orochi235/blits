## A throwing patch can leave a later motion started on the same subject
- where: src/engine/lanes/pull/early.ts:103 (Early.undo)
- scenario: Adapt the existing “leaves a motion unstarted” lane test by cueing the throwing patch on the first subject before the spring on the separate crawl channel. Warm up repeated pulls at spring weight 0, then raise it to 1 and let the first subject's patch throw on the next pull. The fill starts the spring for the marked subjects. Before the first row folds, Lanes.prepare stamps its probe, so Early.undo preserves that subject's spring even though the earlier patch threw before the general fold would have reached it. The spring's read for that subject has a run after the failure with lanes enabled and is undefined with lanes disabled.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/fold.ts
- size: design
- cause: subject probe stamps count as evidence that every early motion on the subject was read
- confidence: likely

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/early.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 3 -->
