## A collected sole motion subject leaves its pending changes in the patch
- where: src/engine/subject/numbers.ts:58 (Numbers.take)
- scenario: Keep a motion patch over all subjects, probe one object, and schedule future retargets for it. Stop holding the object and let it be collected without calling drop, as the weak-key lifecycle allows. If the patch never numbers another subject, only the WeakRef clears. The slot stays occupied and Motions.forget never clears pending changes or previous stretches. A registered subject would release those allocations after collection.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the single-subject fast path skips finalization
- confidence: sure

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 1 findings, files read: 4 -->
