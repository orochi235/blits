## Clone checks compare unwatched bytes when two views share a buffer
- where: src/testing/deep.ts:325 (equal)
- scenario: As in the existing overlapping typed-array and DataView clone test, keep two views on a 12-byte buffer, at offsets 2 and 3. Clone them onto a fresh 12-byte buffer at the same offsets and copy the union of their visible bytes. If the source has a nonzero byte at offset 0, checkPatch reports unequal state even though both views have the same data and still overlap in exactly the same way. The view rule in docs/decisions.md only counts unwatched bytes when the state holds the buffer itself.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared backing storage invokes whole-buffer equality
- confidence: sure

## Independent Node Buffer allocations can be reported as shared state
- where: src/testing/deep.ts:695 (sharedIn)
- scenario: Use the small Buffer.from([1, 2]) allocation from test/values/motion/testing-deep.test.ts inside a patch's state factory, and clone it with Buffer.from(Array.from(state.bytes)). When both allocations land in the same Node buffer pool, checkPatch reports sharing even though their ranges are disjoint and writing either Buffer's elements leaves the other unchanged. The checker follows each view to the entire pool and tests the pool's identity instead of the ranges the states hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: view ranges discarded during sharing checks
- confidence: sure

## Reordering a subject's own keys goes undetected
- where: src/testing/deep.ts:431 (equal)
- scenario: A patch receives a subject with a priority record of named entries, inserted as `{ base: 1, overlay: 2 }`. Its `at` callback deletes `base` and writes the same value back. Iterating the record with `Object.keys` now visits `overlay` first, but checkPatch emits no subject-mutation diagnostic because it compares the same keys and descriptors by lookup and ignores their order. A clone that rebuilds an ordered record in a different insertion order passes the same comparison.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: own-key order ignored
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 3 findings, files read: 5 -->
