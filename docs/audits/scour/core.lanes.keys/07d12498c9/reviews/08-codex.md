## Packed crowd keys interpolate through an exact interior stop
- where: src/engine/lanes/keys/keyrows.ts:201 (KeyRows.search)
- scenario: Cue a scalar keys voice per subject with values 0, 10 and 20 at phases 0, 0.5 and 1. Give the middle stop the easing `{ linear: [0, 0.5] }`. Probe the subjects at the start and again at phase 0.5. The packed crowd applies the easing at 1 and folds 5. The normal key reader takes the authored 10 directly.
- evidence: read
- severity: medium
- size: function
- cause: packed search omits the exact-stop case
- confidence: sure

## A failed lane fill retains its strong subject references
- where: src/engine/lanes/keys/fill.ts:123 (fillAll)
- scenario: Probe a set of object subjects on a laned keys voice with a weight callback. On the next frame have the callback throw, catch the probe error, and discard the subjects while keeping the mix running. The failed fill leaves its subject lookup array populated and keeps those subjects alive until a later successful fill or explicit cleanup. A failed fill should release the temporary references it used.
- evidence: read
- severity: low
- size: function
- cause: subject cache cleanup runs only on successful fills
- confidence: sure

## A keys fill changes the replacement band for subjects skipped by the caller
- where: src/engine/lanes/keys/keyfill.ts:89 (runKeys)
- scenario: Cue a shared keys voice writing a constant color on `color(last())`, with a band of on 0.7 and off 0.3. At voice weight 0.5, probe A and B, leaving both off. At weight 0.9 on the next frame, probe only B. The lane also folds A and turns on its band because A was probed in the preceding frame. At weight 0.5 on the following frame, probe A: its color is present with lanes enabled and absent with lanes disabled, where A never read a weight above the on threshold.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/gather.ts, src/engine/mix/hosts.ts
- size: design
- cause: speculative fills commit hysteresis before a subject is read
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 3 findings, files read: 4 -->
