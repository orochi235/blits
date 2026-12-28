## Allocating an unrelated Node Buffer can be reported as a subject mutation
- where: src/testing/deep.ts:375 (equal)
- scenario: Give checkPatch a subject holding a small Buffer.from([1, 2]), as in test/values/motion/testing-deep.test.ts, and let at() create its delta using a scratch Buffer.from([3, 4]). When both allocations land in Node's current pool, the scratch buffer writes a separate, nonoverlapping range. The origins comparison checks the entire backing ArrayBuffer against its snapshot and blames the patch for changing the subject even though the subject's Buffer is untouched and the subject has no separate reference to the pool.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: origins comparisons use all backing bytes of a lone view as subject data
- confidence: sure

## A worker can make two wrappers of shared memory compare as separate
- where: src/testing/deep.ts:589 (sameStorage)
- scenario: A packer returns structuredClone(buffer) for a fixed SharedArrayBuffer while a worker publishes an on/off byte as 0 or 255. Starting from 0, the first probe changes the byte to 255. If the worker publishes 0 before the source load and 255 before the copy load, the checker sees 0 from the source and 255 from the copy and returns false immediately. Both wrappers still alias live state, which the checker should report or treat as inconclusive. The report concerns the incorrect alias verdict even with the documented probe enabled.
- evidence: read
- severity: low
- fix:
- size: design
- cause: two atomic loads do not establish that the byte stayed unchanged between them
- confidence: sure

## Files read
src/testing/deep.ts

<!-- done: 2 findings, files read: 1 -->
