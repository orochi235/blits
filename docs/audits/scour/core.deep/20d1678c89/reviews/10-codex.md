## A constant getter makes checkPatch reject a faithful default state clone

- where: src/testing/deep.ts:433 (equal)
- scenario: A patch declares state as `{ readonly limit: number; count: number }` and initializes it with `{ get limit() { return 10; }, count: 0 }`. Its step increments `count` and reads `limit`. The default clone carries the same two values and preserves all operations the patch performs on its declared state. checkPatch nevertheless reports unequal state because the original snapshot has an accessor and the clone has the data property that structuredClone is meant to produce.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: function
- cause: default clone validation requires identical property kinds even in value comparison mode
- confidence: sure

## Two small Node Buffers make allocation offsets count as patch output

- where: src/testing/deep.ts:331 (equal)
- scenario: Use the small `Buffer.from([1, 2])` allocation from `test/values/motion/testing-deep.test.ts` for two channels. Have a stateless patch return `{ a: Buffer.from([1, 2]), b: Buffer.from([3, 4]) }` on every sample. When both allocations in each sample come from Node's pool, the corresponding views have the same lengths and bytes but sit at different absolute offsets on the two passes. checkPatch reports different deltas. Two independent, nonoverlapping pooled allocations should compare by their bytes when the patch has returned no reference to the pool itself.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: multiple views of one backing allocation force absolute-offset and full-buffer equality even for independent pooled ranges
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 2 findings, files read: 5 -->
