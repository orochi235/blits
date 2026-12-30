## Clone comparison includes bytes outside every view when two views share a buffer
- where: src/testing/deep.ts:326 (equal)
- scenario: Use the overlapping Uint8Array and DataView state in test/values/motion/testing-deep.test.ts, with byte 0 set to 9 in the source. A custom clone preserves both offsets and their overlap on a new 12-byte buffer, copying the bytes covered by the views and leaving byte 0 at zero. The state exposes neither buffer directly. The checker reports unequal state because the second view triggers a full buffer comparison. It should compare the viewed bytes and preserve their aliasing without requiring the unused prefix to match, as the Behavior decision on viewed bytes specifies.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: multiple views promote their backing buffer to a directly held value
- confidence: sure

## Independent small Node Buffers can be reported as shared patch state
- where: src/testing/deep.ts:695 (sharedIn)
- scenario: Use the Buffer.from([1, 2]) form in test/values/motion/testing-deep.test.ts in a patch state factory that allocates one small Buffer per subject. Consecutive allocations on Node's active pool have distinct, disjoint byte ranges on the same ArrayBuffer. The checker follows both .buffer links and reports that state() shares state, even though writing either state's viewed bytes leaves the other unchanged. The Behavior decision on viewed bytes specifically excludes unrelated bytes in a Node Buffer pool.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: backing-buffer identity comparison discards view ranges
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 2 findings, files read: 5 -->
