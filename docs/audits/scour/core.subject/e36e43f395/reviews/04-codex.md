## Collecting a motion's only subject leaves its queued retargets in the patch
- where: src/engine/subject/numbers.ts:58 (Numbers.take)
- scenario: Keep a tween patch, call its documented `to(node, value)` for its only object subject, and let the node be collected before the patch samples the change. The pending change is stored by slot. The lone-object path creates no finalization registry, so the motion's `forget` never clears that slot's pending changes if no other subject is numbered. The patch retains the abandoned queue for its lifetime, although the subject itself was collected.
- evidence: read
- severity: low
- fix: src/engine/subject/numbers.ts
- size: design
- cause: lone object has no collection callback
- confidence: sure

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 1 findings, files read: 4 -->
