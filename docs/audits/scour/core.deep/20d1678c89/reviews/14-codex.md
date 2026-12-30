## The checker misses mutable data exposed by a stable own getter
- where: src/testing/deep.ts:261 (snapshot)
- scenario: Use the documented checkPatch subject check with a subject whose own enumerable getter `samples` always returns the same `Float32Array` held in a closure. Have at() assign `subject.samples[0] = 1` when the array initially contains zero. The snapshot keeps only the getter descriptor, so equal sees the same getter and misses a change to the subject's samples. A custom clone that shares a frozen holder with the same getter likewise passes the ownership walk even though writing its samples writes the source's samples. Reading the getter here has a stable answer and no side effects.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: descriptor-only traversal omits data reachable through stable accessors
- confidence: sure

## Two returned views make unrelated pool bytes count as patch output
- where: src/testing/deep.ts:332 (equal)
- scenario: Check a patch that consistently returns two views covering bytes 0–1 and 2–3 of the same eight-byte scratch buffer as its delta fields. On each call it writes the same values to those four bytes and also increments a scratch counter stored in byte 4, outside both views. The sampled deltas contain just the two views. Their snapshots have identical viewed bytes, offsets and aliasing, but the equality check promotes the repeated backing buffer to a full-buffer comparison and checkPatch reports a different delta at the same phase. The counter is scratch space, just as an unrelated allocation in the Node Buffer pool can occupy space beyond both views.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: comparing view alias topology also promotes unviewed bytes to output data
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 2 findings, files read: 5 -->
