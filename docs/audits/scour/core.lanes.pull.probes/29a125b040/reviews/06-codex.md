## A kept callback can prevent its subject's probe row from ever being collected
- where: src/engine/lanes/pull/probes.ts:194 (noterFor), src/engine/lanes/pull/probes.ts:225 (noteLoop)
- scenario: A patch on a `last<() => string>()` channel returns a callback that closes over its object subject, for example `() => subject.id` for a selection handler. After probing successive transient subjects, the host discards their poses and references without calling `drop`. The mix's `other` array still roots each callback, which roots its subject and therefore its chain head through the weak subject store. The head never becomes collectible, so the row's finalizer never releases the callback or recycles the row. Repeating this grows the cache with the number of subjects ever probed.
- evidence: read
- severity: medium
- size: design
- cause: strong storage for values whose release depends on a weakly keyed record
- confidence: sure

## Pull history drops present empty vectors
- where: src/engine/lanes/pull/sample.ts:8 (valueAt)
- scenario: Pull a held `[]` on a `vec(0, last<number>())` channel into `new Float64Array(0)` before any retarget requests whole poses. The pull accepts the value, but history reconstructs the frame without the channel. If the held voice is then removed and keys are cued `from: 'current'`, the saved empty vector cannot supply the base and the fallback fold has no value either. A normal whole-pose probe preserves the same present empty vector through `Probes.other`.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/trail.ts, src/engine/lanes/pull/pull.ts
- size: design
- cause: zero-width columns have no sample presence information
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 2 findings, files read: 5 -->
