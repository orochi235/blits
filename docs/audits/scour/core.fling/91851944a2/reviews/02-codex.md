## Removing bounds during a pointer move drops that move's travel
- where: src/fling.ts:189 (fling.follow)
- scenario: Use the optional bounds callback as in the disappearing-bounds test. Press at pointer position 0 with the subject at 1060, then remove the bounds before the next event arrives at position 20. The subject stays at 1060 because the transition rebases at the new pointer position and returns. The transition should preserve the held position at the last pointer position and apply the new 20 pixels, including when the new event is pointerup.
- evidence: read
- severity: medium
- size: function
- cause: rebasing at the incoming pointer position
- confidence: sure

## A target without capture can stay locked to a touch after missing its release
- where: src/fling.ts:142 (fling.down)
- scenario: A stand-in without capture, as supported and tested, forwards element-local pointer events. Touch 7 starts a drag, then lifts outside the forwarded surface. The next touch arrives with ID 8 and is ignored, as are all later touches with fresh IDs. The target needs a way to end the missed drag so a new contact can use the binding.
- evidence: read
- severity: medium
- size: design
- cause: missed releases can only be recovered by reusing the same pointer ID
- confidence: sure

## An empty vector track returns a scalar from its vector-typed method
- where: src/fling/track.ts:43 (track)
- scenario: A caller creates a track<number[]>() like the vector tracker tests and reads velocity for an initial display before the first pointer sample. velocity() returns the number 0, although the type promises an array and the docs promise zero with fewer than two samples. Calling map on the result throws. The API needs an initial shape or a return contract that reflects the uninitialized state.
- evidence: read
- severity: medium
- size: design
- cause: erased generic shape defaults to scalar
- confidence: sure

## Teardown inside a press-triggered wake leaves pointer capture behind
- where: src/fling.ts:180 (fling.down)
- scenario: Bind a cued glide and have its mix's onWake listener unmount the surface by calling the returned cleanup. The press captures the pointer, then push wakes the mix synchronously. Cleanup removes the listeners and sees no active drag. When the listener returns, down writes the held position and installs a drag with no listeners to end it. Cleanup should release the capture and prevent the press from leaving an active drag.
- evidence: read
- severity: medium
- size: function
- cause: capture precedes publishing the drag across a reentrant motion write
- confidence: sure

## Resizing a hard edge can turn an outward drag into an inward fling
- where: src/fling.ts:219 (fling.follow)
- scenario: With give 0 and bounds [0, 100], press on a subject at 100 and move outward to pointer position 10 after 10 ms. Shrink the upper bound to 50 and send a stationary move, then release at pointer position 20 at 30 ms. The resize moves the subject to 50 without updating the velocity history. The release then adds 50 after samples at 100, yielding a negative push even though all pointer travel was outward and the subject stayed against the hard edge except for the resize.
- evidence: read
- severity: medium
- size: function
- cause: velocity samples span a bounds-induced position jump
- confidence: sure

## The overloads accept a home target on a glide
- where: src/fling.ts:80 (fling overloads)
- scenario: Add { home: 0 } to the README's glide binding. It typechecks against the scalar overload and throws immediately because a Glide has no to method. The overloads can make home available only with a motion that has a required to method.
- evidence: read
- severity: low
- size: design
- cause: home is independent of the motion's targeting capability
- confidence: sure

## The checker treats length-tracking views as fixed-length views
- where: src/testing/deep.ts:164 (shellOf)
- scenario: Use a resizable ArrayBuffer for patch state with a Uint8Array constructed without a length. A clone copies the buffer and constructs its view with the old explicit length. checkPatch accepts the clone because the current lengths and buffer capacities match, and its own snapshot makes the same fixed-length view. Growing the original and cloned buffers later exposes different view lengths. DataView has the same distinction.
- evidence: read
- severity: low
- size: design
- cause: view metadata records current extent without tracking mode
- confidence: sure

## Checking a valid out-of-bounds DataView throws during the subject snapshot
- where: src/testing/deep.ts:130 (viewOf)
- scenario: A subject holds a fixed-length DataView into a resizable ArrayBuffer. Shrink the buffer below the view's end before running checkPatch on a patch that leaves the subject alone. Reading the view's byteOffset or byteLength throws during the initial snapshot outside the checker diagnostics. The view is valid and usable after the buffer grows back, and should not crash the checker.
- evidence: read
- severity: low
- size: design
- cause: DataView bounds-checked getters used as unconditional metadata readers
- confidence: sure

## Independently wrapped zero-length growable buffers can evade the sharing check
- where: src/testing/deep.ts:419 (sameStorage)
- scenario: Use new SharedArrayBuffer(0, { maxByteLength: 16 }) as a lazily allocated patch-state buffer. The default structured clone yields a distinct wrapper over the same storage. checkPatch accepts it because sameStorage skips zero-length buffers, but after the live buffer grows the clone observes the growth and its bytes. The checker should diagnose the shared backing storage.
- evidence: read
- severity: low
- size: design
- cause: alias detection requires a presently writable byte
- confidence: sure

## Deep equality can miss a split alias behind an identical object
- where: src/testing/deep.ts:275 (equal)
- scenario: Let item be { n: 1 } and node be { item }. Compare { node, item } with { node, item: { n: 1 } }. The matcher accepts the direct item pair and skips the children of the identical node pair. A later write through node.item is visible through both paths on the left and only one path on the right, so the graphs should compare unequal.
- evidence: read
- severity: low
- size: function
- cause: identity short circuit skips descendant alias pairing
- confidence: sure

## The checker accepts a clone with a different boxed primitive value
- where: src/testing/deep.ts:91 (brand)
- scenario: A patch stores a boxed number from a library that attaches metadata to it. Its custom clone rebuilds new Number(0) with the same metadata even when the state started at new Number(5). checkPatch accepts the clone, although a consumer calling valueOf reads a different value. The snapshot and comparator only see the identical prototypes and own properties.
- evidence: read
- severity: low
- size: design
- cause: boxed primitive storage is omitted from snapshot and equality
- confidence: sure

## A concurrent write can hide a shared backing buffer from the alias probe
- where: src/testing/deep.ts:424 (sameStorage)
- scenario: As in the concurrent-store test, compare a SharedArrayBuffer with a structured-cloned wrapper while another agent stores 42 into their first byte. If the store lands after xor and before the source load, the probe sees 42 and reports independent buffers even though the wrappers alias. checkPatch can miss the shared storage it checks for.
- evidence: read
- severity: low
- size: design
- cause: alias detection assumes the probe byte survives across atomic operations
- confidence: sure

## Files read
src/fling.ts
src/fling/track.ts
src/shared.ts
src/testing/deep.ts

<!-- done: 12 findings, files read: 4 -->
