## checkPatch misses aliasing between a record's state and another record's kept value
- where: src/testing.ts:276 (checkPatch)
- scenario: An initializer makes a fresh state object every time, but at keeps the first state it ever saw through a closure. The checker can report sharing when both reads keep the same object, but misses the case where the first read keeps an independent object and the second keeps the first record's state. The two states and the two kept values are independently disjoint, yet changing the second kept value changes the first record.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: state and kept graphs are compared separately
- confidence: sure

## checkPatch misses changing values supplied by a declared prototype getter
- where: src/testing.ts:244 (checkPatch)
- scenario: A patch declares x and returns a class instance whose prototype getter x returns a number from a closure that changes between reads. The mix reads delta.x and sees the change. The checker collects own and enumerable inherited keys, so it omits x and compares two empty deltas.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: delta comparison enumerates keys instead of reading all declared channels
- confidence: sure

## checkPatch rewinds elapsed time between step and at
- where: src/testing.ts:223 (checkPatch)
- scenario: Check a duration-zero integrator whose step records setting.elapsed as the time of its last update and whose at rejects reading earlier than that update. By default the last step receives elapsed 500 ms, and at then receives elapsed 0 ms even though its timestamp is 500 ms. An ordinary forward voice without a remap presents the same elapsed time to the last step and the read at that sample.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: step and at use different origins for the simulated voice clock
- confidence: sure

## checkPatch misses kept values whose alias is split by history copying
- where: src/testing.ts:281 (checkPatch)
- scenario: A patch uses two stable keep owners as handles for reading and advancing the same per-record accumulator. Both initializers return that record's accumulator, which is fresh for every record. The checker accepts each cloneable kept value and finds no sharing across records. History copies each entry independently, so after a restore the update through one owner is invisible through the other. The same split occurs when an owner keeps setting.state itself.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: kept values are validated in isolation from one another and from state
- confidence: sure

## checkPatch rejects a valid round trip if pack adds fresh metadata
- where: src/testing.ts:425 (checkPack)
- scenario: A stateful patch packs { count, savedAt: Date.now() } or includes an incrementing save identifier for diagnostics. Unpack restores count and ignores the metadata. Both restored states are equal and independent, but the checker reports that unpack gave another state when the next pack generates different metadata.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: function
- cause: repacked data equality is treated as part of the pack/unpack contract
- confidence: sure

## Snapshots throw on a DataView made temporarily out of bounds by a buffer resize
- where: src/testing/deep.ts:130 (viewOf)
- scenario: A patch test holds a DataView over the tail of a resizable ArrayBuffer and shrinks the buffer while keeping the view for reuse after it grows again. Checking a patch with that view on the subject aborts at the initial snapshot, even when the patch never touches it, because the native offset and length getters throw while the view is out of bounds.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: snapshot assumes every DataView has readable bounds
- confidence: sure

## checkPatch accepts a clone that turns a length-tracking view into a fixed-length view
- where: src/testing/deep.ts:285 (equal)
- scenario: State holds a Uint8Array made without an explicit length over a resizable ArrayBuffer, as in the buffer-resize scenarios exercised by test/values/motion/testing-deep.test.ts. A custom clone independently copies the backing buffer with the same capacity but creates the new view with an explicit current length. It passes the checker. After buffer growth, the live view includes the new bytes and the copy still ends at its old length.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: view comparison captures current bounds but omits length tracking
- confidence: sure

## checkPatch misses shared storage in distinct empty growable buffer wrappers
- where: src/testing/deep.ts:415 (sameStorage)
- scenario: A state starts with a zero-length growable SharedArrayBuffer and its clone uses structuredClone. The wrappers differ, and the storage probe exits because there is no first byte, so the checker accepts the clone. Growing either wrapper and writing into the newly allocated bytes changes what the other wrapper sees.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: alias detection requires an allocated byte
- confidence: sure

## Clone and pack mutation checks miss changes to a callback's writable properties
- where: src/testing/deep.ts:205 (snapshot)
- scenario: State contains a callback with a writable count property, as in test/values/motion/testing-deep.test.ts. Pack increments callback.count and emits it, and unpack makes a fresh callback state, or a custom clone increments callback.count before returning its copy. The mutation comparison holds the original callback on both sides, so it misses the count change even if a separate diagnostic flags the returned state.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts, src/testing.ts
- size: function
- cause: snapshots without origin tracking keep functions by reference
- confidence: sure

## Mutable inherited subject data escapes the mutation check
- where: src/testing/deep.ts:210 (snapshot)
- scenario: A subject inherits a settings object from its prototype. Its patch updates subject.settings.enabled and returns a constant delta. The settings change affects the subject and other instances sharing the prototype, but the checker reports no mutation because the original subject and baseline retain the same prototype and the comparison never inspects its data.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: prototypes are retained and compared only by identity
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 10 findings, files read: 5 -->
