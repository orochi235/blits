## Clone validation rejects independently copied callback state
- where: src/testing/deep.ts:311 (equal)
- scenario: Extend the documented custom-clone pattern for callback-valued state using the counter callback in test/values/motion/testing-deep.test.ts. A callback factory creates the same behavior and initializes its own count to the source count. A clone using that factory is rejected by identity, while reusing the callback is rejected by sharedIn because count is writable. The checker should be able to accept an independent copy of the callback's own data.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: function identity substitutes for comparison of callable state
- confidence: sure

## Shared subgraphs hide changes in alias topology
- where: src/testing/deep.ts:323 (equal)
- scenario: A patch state holds a shared frozen record with a frozen point inside it, plus a direct reference to the same point. The clone safely shares the frozen record but makes an independent copy for the direct reference. Equality skips the identical record and never pairs its child, so it accepts the clone even though the clone breaks the alias. The same shortcut can hide shared backing buffers reached through an identical view.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: identity shortcut skips descendant pairing
- confidence: sure

## View counts combine references from both compared graphs
- where: src/testing/deep.ts:363 (equal)
- scenario: Compare new Uint8Array(buffer, 0, 2) with new Uint8Array(buffer, 2, 2) over one zero-filled four-byte buffer. Each graph has only one view and no explicit buffer reference, so the documented comparison is by viewed bytes. Both counts go to the same map entry, which makes equality require matching offsets and return false.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: backing-buffer reachability counted across comparison sides
- confidence: sure

## Clone validation accepts fixed-length views in place of length-tracking views
- where: src/testing/deep.ts:180 (shellOf), src/testing/deep.ts:354 (equal)
- scenario: Extend the resizable-buffer clone cases in test/values/motion/testing-deep.test.ts to state containing new Uint8Array(buffer) with omitted length. A clone that slices the resizable buffer via structuredClone and supplies the current length explicitly compares equal. After growing either backing buffer, the original view grows and the clone's stays fixed. A DataView built with and without byteLength has the same issue.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: view representation records current extent and discards resize behavior
- confidence: sure

## A clone can retain shared growth for a zero-length growable buffer
- where: src/testing/deep.ts:505 (sameStorage)
- scenario: Start the growable shared buffer in test/values/motion/testing-deep.test.ts at length zero with maxByteLength 16 and clone it through structuredClone. The two wrappers compare equal and sharedIn returns undefined, yet growing the clone to four bytes grows the source, and writes to the new bytes are shared.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: zero current bytes treated as proof of independent storage
- confidence: sure

## Alias checking exposes a temporary write to live shared memory
- where: src/testing/deep.ts:508 (sameStorage)
- scenario: Use the SharedArrayBuffer state from test/values/motion/testing-deep.test.ts for a worker-visible byte counter or flag. Another worker can load the byte between xor and restoration and act on the probe as actual state. A concurrent store of the probe value can also be overwritten by the restoration because compareExchange cannot distinguish it from the probe's write.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: design
- cause: alias detection writes probe bytes into application storage
- confidence: sure

## Clone and mutation checks ignore boxed primitive values
- where: src/testing/deep.ts:106 (brand), src/testing/deep.ts:211 (shellOf)
- scenario: A patch uses a boxed String in documented structured-cloneable state, with a custom clone that returns Object.create(String.prototype, Object.getOwnPropertyDescriptors(state)). The clone passes the equality and sharing checks despite throwing from valueOf because it lacks the string internal slot. The same fallback lets a clone change a boxed Number from new Number(1) to new Number(2) without a diagnostic, since those wrappers have the same prototype and own descriptors.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: boxed primitive payload omitted from snapshots and equality
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 7 findings, files read: 1 -->
