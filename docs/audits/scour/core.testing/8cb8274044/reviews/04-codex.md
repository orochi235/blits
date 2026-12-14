## Kept values that share objects can pass even though a history copy splits them
- where: src/testing.ts:280 (checkKept)
- scenario: A patch initializes two keep owners with the same fresh counter within each subject record, increments through one owner, and reads through the other. The owners share no objects across fresh records and each counter clones successfully on its own, so checkPatch misses that the history store clones each kept value separately in src/engine/history/pack.ts and the restored owners no longer see each other's writes. The same issue applies when a keep value aliases the patch state.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/pack.ts, src/testing/deep.ts
- size: design
- cause: values validated and copied individually
- confidence: sure

## Clone and pack can replace objects inside live state without a mutation diagnostic
- where: src/testing.ts:366 (packState), src/testing.ts:379 (checkClone)
- scenario: A patch keeps a position object in its state and its clone or pack callback assigns state.position = { ...state.position } before returning an otherwise valid copy or payload. A caller retaining the previous position loses its connection to the live state, but the mutation checks compare structure and descriptors alone, so the replacement passes. The subject mutation check already detects the equivalent change with origins.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing identity tracking in mutation snapshots
- confidence: sure

## The delta check misses divergent reads after at initializes different kept values
- where: src/testing.ts:265 (checkPatch)
- scenario: A patch uses at.keep(owner, () => ++counter), returns a constant at phase 0, then returns the kept counter as x at every later phase. The two fresh runs diverge solely because of the first at call. The phase-0 deltas match, later delta comparisons are skipped because the saved starts now differ, and the two primitive keep values pass the alias and clone checks. A replay from the same initial record can give a different x with no diagnostic.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: comparing inputs without checking how a read changes them
- confidence: sure

## A valid packer can be rejected for changing incidental serialization data
- where: src/testing.ts:425 (checkPack)
- scenario: A packer wraps a counter in { counter, captureId: ++nextCaptureId } for store diagnostics, and unpack recreates the state from counter. Both independent restores have the original counter and share no mutable state. The checker packs the restored state again and compares the entire envelope, so it reports that unpack restored a different state. The same problem affects clone validation when both hooks are supplied.
- evidence: read
- severity: low
- fix:
- size: design
- cause: serialized representation treated as canonical state
- confidence: sure

## The checker can throw before testing a patch whose subject has a temporarily out-of-bounds DataView
- where: src/testing/deep.ts:124 (viewOf)
- scenario: A subject holds a fixed-length DataView into a resizable ArrayBuffer. Its backing buffer is shrunk below the end of that view between uses, and a patch reading only the subject's ID is checked while the view is out of bounds. DataView's byteOffset and byteLength getters throw in that state. snapshot(subject) calls them outside the callback error handler, so checkPatch throws before calling the patch. The view and buffer are still valid objects and the view becomes usable again after the buffer grows.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: design
- cause: view introspection assumes an in-bounds DataView
- confidence: sure

## Clone checking conflates length-tracking and fixed-length views
- where: src/testing/deep.ts:160 (shellOf), src/testing/deep.ts:283 (equal)
- scenario: A state uses new Uint8Array(buffer) to track the length of a resizable backing buffer. Its custom clone correctly copies the buffer and capacity but constructs new Uint8Array(copiedBuffer, 0, state.length). The fixed-length copy compares equal at the current length and shares no storage. When a supported buffer grows, the original view exposes the new bytes and the clone does not. The checker itself constructs its comparison view with an explicit length.
- evidence: read
- severity: low
- fix:
- size: design
- cause: view comparison uses current dimensions alone
- confidence: sure

## Alias checks miss different wrappers of an empty growable shared buffer
- where: src/testing/deep.ts:415 (sameStorage)
- scenario: A patch starts a byte queue with a zero-byte growable SharedArrayBuffer and clones its state via structuredClone. That creates an equal wrapper over the same backing storage. The checker skips empty buffers, so the clone passes and later growing or writing through either record changes both queues.
- evidence: read
- severity: low
- fix:
- size: design
- cause: byte probe requires allocated storage
- confidence: sure

## The checker misses packed records that share a staging buffer
- where: src/testing.ts:420 (checkPack)
- scenario: A packer serializes a numeric state into a reusable Uint8Array backed by SharedArrayBuffer and returns that staging view. Unpack copies the bytes into independent state. The check passes because the original state has no buffer, both restores initially match, and neither restore shares state. A history store's structuredClone leaves its saved payload backed by the same staging bytes, so packing another frame overwrites the earlier frame.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: stored payload checked against live state alone
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 8 findings, files read: 5 -->
