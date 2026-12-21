## Removing bounds drops the pointer travel that arrives with the change
- where: src/fling.ts:189 (follow)
- scenario: Start dragging at position 50 with bounds [0, 100]. Remove the bounds, then release 20 pixels farther along the followed axis without an intervening move event. The release leaves the subject at 50 and records another sample at 50. It should apply the 20 pixels from the last observed pointer position and sample the resulting position.
- evidence: read
- severity: medium
- fix: src/fling.ts
- size: function
- cause: rebasing at the incoming pointer and returning before applying travel
- confidence: sure

## Expanding bounds can move a stationary pointer's held subject
- where: src/fling.ts:203 (follow)
- scenario: Catch a glide at 1060 with bounds [0, 1000] and give 120, then expand the upper edge to 1300 and release without changing the pointer coordinate. The old inverse-resistance origin is about 1218, so release sets the subject to 1218 even though 1060 is now inside the bounds and the pointer never moved.
- evidence: read
- severity: medium
- fix: src/fling.ts
- size: function
- cause: reusing a drag origin encoded against the previous edges
- confidence: sure

## A glide can be given a spring home in a typechecked call
- where: src/fling.ts:76 (fling)
- scenario: Pass a stock scalar glide and { home: 0 } to fling. The overload accepts it because home and to are independently optional, then fling throws during setup. The option's type should require a motion with a to method whenever a home is supplied.
- evidence: read
- severity: low
- fix: src/fling.ts
- size: design
- cause: no type relationship between home and motion.to
- confidence: sure

## A fresh vector tracker returns a number
- where: src/fling/track.ts:43 (track)
- scenario: Initialize track<[number, number]>() and destructure velocity() before the first sample. The call typechecks and the method promises a zero with fewer than two samples, but returns scalar 0, which throws when destructured. The API needs a way to supply the vector shape at construction or a return type that reflects the uninitialized state.
- evidence: read
- severity: medium
- fix: src/fling/track.ts
- size: design
- cause: scalar default cannot represent an unsampled vector track
- confidence: sure

## Resizing bounds can fling the subject opposite to the pointer
- where: src/fling.ts:216 (follow)
- scenario: With give 0 and bounds [0, 1000], press at subject position 500, move the pointer 10 pixels right at 10 ms, then shrink the upper edge to 100 and release one pixel farther right at 20 ms. The tracker sees subject positions 500, 510, and 100, and passes a velocity of -20,000 units/s to push. A layout change should contribute no drag velocity, particularly when the pointer is pressing outward against a hard edge.
- evidence: read
- severity: medium
- fix: src/fling.ts
- size: function
- cause: velocity regression mixes positions from different bounds
- confidence: sure

## A track's velocity type can promise a literal that the regression never returns
- where: src/fling/track.ts:19 (Track.velocity)
- scenario: Track an input typed as the union 0 | 1, such as a button position. With samples 0 and 1 ten milliseconds apart, track<0 | 1>().velocity() is typed as 0 | 1, but yields 100. Consumers can use an exhaustive switch over the declared values and miss the actual result. The output type should widen input component types to numbers, as motion reads already do.
- evidence: read
- severity: low
- fix: src/fling/track.ts
- size: design
- cause: reusing the input value type for computed velocities
- confidence: sure

## Comparing typed views misses a clone that stops tracking buffer growth
- where: src/testing/deep.ts:159 (shellOf)
- scenario: Give checkPatch a state containing a Uint8Array over a resizable buffer, created with new Uint8Array(buffer) so it tracks the buffer length. Let a custom clone copy the same bytes and buffer capacity but construct its view with an explicit initial length. The comparison passes because snapshot also constructs a fixed-length view, and equal checks only the current extent. When the patch later grows the buffer, only the original view grows.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: design
- cause: snapshots and equality discard view length tracking
- confidence: sure

## A detached buffer in a subject makes checkPatch throw during setup
- where: src/testing/deep.ts:182 (shellOf)
- scenario: A subject retains an ArrayBuffer after handing it to a worker in a transfer list. Calling checkPatch with that subject throws from new Uint8Array(buffer) while taking the initial snapshot, even if the patch only reads other subject fields. Snapshot and comparison need to handle the detached state without constructing a view over it.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: assuming buffer objects always permit new views
- confidence: sure

## A cloned empty growable shared buffer can still share live storage
- where: src/testing/deep.ts:419 (sameStorage)
- scenario: A patch starts a shared queue with a zero-length growable SharedArrayBuffer and uses structuredClone in its custom clone. The checker treats the separate wrappers as independent because there is no byte to probe. Growing the clone's buffer later grows the original buffer as well, so the checker has accepted a clone that shares mutable state.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: treating unprobeable empty buffers as independent
- confidence: sure

## Shared callback metadata can change through a configurable accessor
- where: src/testing/deep.ts:350 (callableData)
- scenario: Store a callback in patch state and define a configurable getter for its mode property. A custom clone shares the callback. The checker accepts the shared reference because it skips the accessor descriptor, even though redefining mode on the cloned callback also changes the live callback. The getter can be a pure constant and need never run during the check.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: treating data descriptors as the only mutable callable properties
- confidence: sure

## A temporarily out-of-bounds DataView makes checkPatch throw
- where: src/testing/deep.ts:130 (viewOf)
- scenario: A patch subject holds a fixed-length DataView at offset 8 into a 16-byte resizable buffer. Shrink the buffer to 4 bytes before calling checkPatch. Even a patch that ignores the view cannot be checked because reading its byteOffset throws. This is a valid temporary view state and the view becomes usable again after the buffer grows.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: assuming view offsets and lengths can always be read
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/shared.ts
src/testing/deep.ts

<!-- done: 11 findings, files read: 4 -->
