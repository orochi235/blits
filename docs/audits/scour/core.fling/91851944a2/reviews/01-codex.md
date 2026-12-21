## The first pointer movement after bounds disappear is discarded
- where: src/fling.ts:189 (follow)
- scenario: Catch a subject at 1060 with bounds [0,1000] and pointer Y at 0, remove the bounds, and release at Y=20 without an intervening move. The disappearance branch rebases at Y=20, keeps the subject at 1060, and records the old position as a new sample. The unbounded 20-pixel movement should carry the subject to 1080 and contribute to the release velocity.
- evidence: read
- severity: medium
- size: function
- cause: rebasing against the current event instead of the last processed pointer position
- confidence: sure

## Widening bounds can move a held subject while the pointer stays still
- where: src/fling.ts:203 (follow)
- scenario: Catch a subject at 1060 with maximum 1000 and give 120, then resize the viewport so the maximum is 1300. A stationary release places the subject at about 1218 because its old inverse-resistance origin is now inside the bounds. The held value 1060 is valid inside the new bounds and should stay put when the pointer has not moved.
- evidence: read
- severity: medium
- size: function
- cause: reusing the inverse-resistance origin after the edge that defined it moves
- confidence: sure

## Teardown from a wake listener leaves the pressing pointer captured
- where: src/fling.ts:179 (down)
- scenario: Attach a fling to a cued, idle glide and register an onWake listener that calls its disposer when the panel is removed. The press captures the pointer and its push wakes the mix synchronously through the motion owner's changed hook. The disposer removes the event listeners while drag is still undefined, then down installs a drag after disposal. Capture stays active until the browser releases it, or indefinitely on a stand-in, instead of being released by teardown.
- evidence: read
- severity: medium
- size: function
- cause: capture is taken before the teardown-visible drag is published
- confidence: sure

## An empty tuple tracker returns a scalar despite its declared return type
- where: src/fling/track.ts:91 (velocity)
- scenario: Create track<[number, number]>() and destructure const [vx, vy] = t.velocity() to initialize a display before the first pointer sample. The call typechecks but returns the number 0, so destructuring throws. The type should account for the missing initial shape or construction should establish the width.
- evidence: read
- severity: medium
- size: design
- cause: the generic return shape is asserted before any sample establishes it
- confidence: sure

## A track reports the input's literal type for a computed velocity
- where: src/fling/track.ts:19 (Track.velocity)
- scenario: Track the active index of a two-item control as track<0 | 1>(), adding index 0 at 0 ms and index 1 at 20 ms. The declared velocity can be used to index a two-item tuple, but the actual value is 50 and the lookup returns undefined. The velocity type should widen the numbers, as motion readings do.
- evidence: read
- severity: low
- size: design
- cause: the sample type is reused for the result of a numeric calculation
- confidence: sure

## Fling writes values outside the supplied motion's declared input type
- where: src/fling.ts:111 (value)
- scenario: Wrap a two-position control in a structural motion whose set accepts 0 | 1 and uses it as an index into its two display positions. Register it via fling<Page, Pose, 0 | 1>, catch it at 0, then drag 20 pixels. The call typechecks, but fling sends 20 to set, so the control reads a missing position. Registration needs to require a motion whose write methods accept the full range that the drag generates.
- evidence: read
- severity: low
- size: design
- cause: continuous drag output is cast to the motion's potentially narrower input type
- confidence: sure

## Clone checking accepts a fixed-length view in place of a length-tracking view
- where: src/testing/deep.ts:301 (equal)
- scenario: Give checkPatch state containing a four-byte Uint8Array constructed without a length over a resizable buffer with capacity 16, like the resizable-buffer fixtures. Have clone copy the buffer and pass an explicit length of four to its new view. The checker accepts the clone because its current metadata and bytes match. After both buffers resize to eight bytes, the source view exposes eight elements and the clone still exposes four. The snapshot also constructs every view with an explicit length, erasing the distinction on the expected side.
- evidence: read
- severity: low
- size: design
- cause: snapshot and equality reduce views to their current extent
- confidence: sure

## A temporarily out-of-bounds DataView aborts subject checking
- where: src/testing/deep.ts:130 (viewOf)
- scenario: A subject keeps a DataView at byte offset 4 over an eight-byte resizable buffer and shrinks the buffer to two bytes before calling checkPatch. The view is a valid retained handle and can become usable again after a resize. Its offset getter throws while creating the initial subject snapshot, so checkPatch throws before it runs even a patch that leaves the subject alone.
- evidence: read
- severity: low
- size: function
- cause: reading DataView extent through getters that throw while the view is out of bounds
- confidence: sure

## A transferred buffer still referenced by a subject aborts subject checking
- where: src/testing/deep.ts:182 (shellOf)
- scenario: A subject retains its old pixel buffer after transferring the buffer to a worker and then runs checkPatch on a patch that reads only other subject fields. The initial snapshot tries to create a Uint8Array of the detached buffer and throws. The checker should be able to compare an unchanged detached buffer, or report the unsupported state through its diagnostics.
- evidence: read
- severity: low
- size: function
- cause: snapshot assumes that any branded ArrayBuffer can still supply a byte view
- confidence: sure

## A zero-length growable shared buffer can evade the clone alias check
- where: src/testing/deep.ts:419 (sameStorage)
- scenario: Initialize shared state with a growable SharedArrayBuffer of length zero and maximum 16, then clone the state with structuredClone. The backing store is shared through separate wrappers, but the alias probe returns false because there is no first byte. The checker accepts the clone even though growing either wrapper and writing through it changes storage visible from the other.
- evidence: read
- severity: low
- size: design
- cause: equating absence of a probe byte with absence of shared storage
- confidence: sure

## A concurrent write can hide shared backing storage from the alias check
- where: src/testing/deep.ts:423 (sameStorage)
- scenario: Check a clone of shared worker state while the worker publishes a status byte at offset zero. If the worker stores 42 between the probe's XOR and its load, the load no longer sees the probe value and the checker treats the two wrappers as independent. The restore logic preserves the worker's write, but checkPatch can now approve shared mutable storage.
- evidence: read
- severity: low
- size: design
- cause: a single observation of a live probe byte is treated as a conclusive alias test
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/shared.ts
src/testing/deep.ts

<!-- done: 11 findings, files read: 4 -->
