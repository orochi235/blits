## A drag drops the pointer travel on the event that removes its bounds
- where: src/fling.ts:189 (fling.follow)
- scenario: Press with a held value of 1060 and bounds [0, 1000], remove the bounds, then release 20 pixels inward without an intervening move. The bounds-removal branch keeps the value at 1060, samples that same value, and rebases at the release coordinate. The unbounded drag should land at 1040 and include the final 20 pixels in its release velocity.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: function
- cause: bounds removal rebases at the incoming pointer coordinate before following it
- confidence: sure

## A vector tracker returns a number before its first sample
- where: src/fling/track.ts:91 (track.velocity)
- scenario: Create a track<[number, number]>() and read velocity before the first pointer sample. The declared tuple return makes destructuring typecheck, but the initial scalar flag makes the result the number 0, which throws when destructured. The documented zero for fewer than two samples needs a known shape, or the type must expose the empty case.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: design
- cause: the generic vector shape has no runtime representation before sampling
- confidence: sure

## The checker accepts a clone that turns a length-tracking view into a fixed view
- where: src/testing/deep.ts:163 (shellOf), src/testing/deep.ts:302 (equal)
- scenario: Keep a Uint8Array created without a length over a resizable ArrayBuffer as patch state. A custom clone copies the resizable buffer but passes the source's current length to the new view constructor. The checker accepts the clone because the current lengths, offsets, bytes and capacities agree. Growing the buffers later enlarges only the source view. The same comparison misses fixed-length DataView copies.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: view snapshots and comparisons retain current length but lose length-tracking behavior
- confidence: sure

## The checker accepts a clone that changes a boxed primitive's value
- where: src/testing/deep.ts:191 (shellOf), src/testing/deep.ts:277 (equal)
- scenario: Use a cloneable state record containing new Number(1) and a custom clone that gives it new Number(2). Snapshotting produces an object with Number.prototype and no numeric payload. Equality then sees matching prototypes and empty own-key lists and accepts 2 as equivalent to 1, although a patch reading valueOf() sees the wrong value.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: boxed primitive internal values are omitted from snapshots and equality
- confidence: sure

## An out-of-bounds DataView can abort checkPatch before it reports findings
- where: src/testing/deep.ts:130 (viewOf)
- scenario: Pass checkPatch a subject that keeps a DataView at byte offset 8 in a resizable buffer, then shrink the buffer below offset 8 before starting the check. Keeping the view allows it to become usable once the buffer grows again. The initial subject snapshot calls DataView's byteOffset getter, which throws while the view is out of bounds, so even a patch that only reads the subject's unrelated fields cannot be checked.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: unconditional DataView getters can throw on a legitimate post-resize state
- confidence: sure

## A zero-length growable shared buffer can sneak through the alias check
- where: src/testing/deep.ts:419 (sameStorage)
- scenario: A patch starts with a zero-length growable SharedArrayBuffer and clones it with structuredClone, producing another wrapper for the same storage. Equality accepts the identical capacities and empty bytes, then sharedIn reports no alias. Growing the clone to make room for its first record also grows the original.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: the alias check requires an existing byte even when storage can grow
- confidence: sure

## Checking for shared storage temporarily changes data visible to workers
- where: src/testing/deep.ts:422 (sameStorage)
- scenario: A patch's SharedArrayBuffer starts with a flag byte of 0 that a worker reads using Atomics.load. Checking a copy XORs the byte to 255 and then restores it. A worker that reads during the probe sees a flag value the application never set. A concurrent store in the same window can also make the check miss the alias.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: live application data is used as an alias probe
- confidence: sure

## A stand-in with a capture setter can stay stuck after missing pointerup
- where: src/fling.ts:142 (fling.down)
- scenario: Use the partial PointerTarget shape from test/fling.test.ts's stage, which records setPointerCapture and omits hasPointerCapture. Press, move, then release outside the stand-in so it never receives pointerup. A subsequent mouse press reuses the same pointer ID, but is ignored indefinitely because the optional capture query returns undefined. The same missed release recovers on a target with no capture setter.
- evidence: read
- severity: low
- fix: test/fling.test.ts
- size: function
- cause: a setter alone is treated as proof that capture is still active
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 8 findings, files read: 5 -->
