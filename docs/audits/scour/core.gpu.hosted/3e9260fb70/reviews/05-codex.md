## Seeking across a subject drop loses the hosted patch's previous sampling clock
- where: src/gpu/hosted.ts:251 (Hosted.drop)
- scenario: With history enabled and a shader still using the stand-in kernel, sample a registered subject at mix times 20 and 40, drop it at 50, and seek to 45 before probing it on the CPU. Hosted.drop deletes the clock, and Hosted.back has no drop snapshot to restore. The next hosted at() sees dt count from the voice origin instead of from 20, the retained step before the drop. The same sequence is covered for GPU weight callbacks in test/gpu-reads-dt.test.ts.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/reads.ts
- size: design
- cause: hosted clocks have no drop journal
- confidence: sure

## A shared motion can keep a discarded mirror listening after teardown
- where: src/gpu/mirrors.ts:90 (Mirrors.of)
- scenario: Cue one motion patch in two eligible voices on one mix. Constructing the second mirror detaches and removes the first from by, but prepare still holds both. If a due retarget's release callback throws during the first mirror's deferred preparation, it throws after that mirror reacquires the watch and before the second mirror can take it back. Closing the GPU side only detaches mirrors in by, so a retained patch keeps the discarded mirror, its row buffer, and the registered subjects alive.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/prepare.ts
- size: design
- cause: mirror removed from ownership before deferred preparation
- confidence: sure

## A stable subject list lets dead motion references accumulate indefinitely
- where: src/gpu/mirrors.ts:88 (Mirrors.of)
- scenario: Keep the same subjects registered and repeatedly cue fresh motion patches, let the voices expire, and drop the application's patch references. The settled mirror is removed from by, but each patch leaves a WeakRef object in motions. Only relist sweeps these entries, so an indefinitely running animation keeps one wrapper per retired patch even after collection.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: function
- cause: dead WeakRefs swept only on registration changes
- confidence: sure

## A hosted patch gets a longer dt after a zero-weight frame than a CPU probe does
- where: src/gpu/hosted.ts:176 (Hosted.values)
- scenario: While a shader runs on the stand-in, fold a registered subject at 20 ms with positive weight, at 40 ms with a per-subject weight signal returning zero, and at 60 ms with positive weight again. Hosted.values skips the clock update at 40, so the last at() gets dt 40. CPU contribution skips at() at zero weight too, but still records the probe time, so its last at() gets dt 20.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: silence skips the probe clock along with the patch callback
- confidence: sure

## CPU probes cannot inherit the clock of a patch sampled on the stand-in
- where: src/gpu/hosted.ts:215 (Hosted.commit)
- scenario: Sample a shader on a stand-in at 20 and 40 ms, then probe the subject on the CPU for the first time at 60 ms, as a host can do after a stand-in stops supplying the channel. The hosted patch clock says the next dt is 20 ms, but the CPU has no record of those reads and counts from the cue. The GPU sample hook transfers only weight-signal clocks, so using a constant weight isolates the discrepancy.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts
- size: design
- cause: hosted sample times are only shared in the CPU-to-hosted direction
- confidence: sure

## Files read
src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 5 findings, files read: 4 -->
