## Fresh Node Buffers can be reported as shared patch state
- where: src/testing/deep.ts:593 (partsOf), src/testing/deep.ts:695 (sharedIn)
- scenario: Use the Node Buffer subject pattern in test/values/motion/testing-deep.test.ts for state instead, with state returning { bytes: Buffer.from([1, 2]) } on each call. When both allocations fit in the same Node slab, their byte ranges are disjoint, but checkPatch reports that state() hands every subject the same state.bytes.buffer. Writing through either Buffer's indexes cannot change the other. The decision to treat a view as its viewed bytes already lets the subject checker ignore other allocations in that slab.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: storage reachability loses the view's byte range
- confidence: sure

## The subject checker copies an entire backing buffer for a small view
- where: src/testing/deep.ts:184 (shellOf), src/testing/deep.ts:202 (shellOf)
- scenario: Pass checkPatch a subject with a short Uint8Array window into an already-loaded large binary asset, as in the view-only subject pattern in test/values/motion/testing-deep.test.ts. No subject field holds the backing buffer separately. Before running any patch callback, snapshot tries to allocate and copy the whole asset. This makes checking a few visible bytes cost an extra allocation the size of the asset and can fail when there is room for the original asset but not another copy. equal in subject mode only checks the viewed range.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: eager whole-buffer snapshot for view-only subjects
- confidence: sure

## Checked clones can share a data-bearing callback that can acquire more state
- where: src/testing/deep.ts:570 (mutableCallable)
- scenario: Extend the callback state pattern in test/values/motion/testing-deep.test.ts with an immutable own count defined using Object.defineProperty and a typed optional peak field initialized on first use. Each state() call creates its own callback, but a custom clone spreads the containing record and reuses that callback. If the sampled reads never initialize peak, checkPatch passes the clone because count is neither writable nor configurable. A later use that assigns peak on the projected copy changes the live callback's data too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mutability check ignores extensibility of data-bearing functions
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 3 findings, files read: 5 -->
