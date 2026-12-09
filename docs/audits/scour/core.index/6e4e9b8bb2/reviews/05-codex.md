## checkPatch skips the default state copier
- where: src/testing.ts:170 (checkPatch)
- scenario: A patch follows the documented custom-class state pattern and returns a new class instance per subject, but forgets its clone callback. All checker runs agree and no copy is attempted, so the checker passes. A mix copying the state for a read at another time uses structuredClone, which drops the prototype and can make a subsequent callback calling a state method throw. State holding a function instead makes structuredClone itself throw.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone checking runs only when a custom clone exists
- confidence: sure

## A throwing phase hides other phases' invalid writes
- where: src/testing.ts:145 (checkPatch)
- scenario: A library uses checkPatch as documented to report stray writes across a pass. Its patch returns an undeclared y channel at phase 0.25 and throws at phase 0.5. Both reads discard the whole result array when map throws, so the checker reports the throw and loses the successful phase's invalid write.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one exception handler wraps the entire phase sweep
- confidence: sure

## Deep checking misses changes to property mutability
- where: src/testing/deep.ts:116 (equal)
- scenario: A patch freezes an ordinary object subject during at(), for example Object.freeze(subject) on a mutable record with an id. The snapshot has the original descriptors, but equality only compares values and accessor identities. The checker reports no subject mutation even though the host can no longer edit that subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equality ignores descriptor flags and extensibility
- confidence: sure

## Deep checking accepts a state copy that breaks shared backing storage
- where: src/testing/deep.ts:103 (equal)
- scenario: A patch keeps two overlapping typed-array views over one buffer, uses one to write and the other to read, and provides a clone that copies each view into a separate buffer. checkPatch accepts it because the bytes initially match and neither copy shares storage with the original. After copying, a write through one view no longer reaches the other. The same check accepts an unpack implementation that splits the storage.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: snapshots and equality flatten views to independent byte sequences
- confidence: sure

## The show handle exposes fade options that its owner cannot take
- where: src/show.ts:236 (play)
- scenario: A host uses the returned handle to fade only one subject with handle.fade({ subject: row, over: 100 }). This typechecks because ShowHandle extends Handle. The runtime handle is an owner, whose fade contract excludes subject and deadline. The show return type should expose the owner contract.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: line
- cause: ShowHandle inherits the ordinary voice handle
- confidence: sure

## play throws after scheduling a show on an engine with non-extensible handles
- where: src/show.ts:269 (play)
- scenario: A custom Engine delegates to the stock mix and returns a non-extensible owner handle, for example a frozen façade whose methods delegate to the underlying owner. Such a handle supports the entire OwnerHandle contract. play cues the show successfully, then Object.assign throws while attaching cues outside the cleanup block, leaving the show running without returning its handle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: play adds a property to an engine-owned handle after the cleanup boundary
- confidence: sure

## Typed show cues can specify mutually exclusive timing fields
- where: src/show.ts:137 (check)
- scenario: A typed editor keeps a cue's length while switching to an end marker, or sets freeze to after while retaining an end marker. Both cue objects typecheck as KindCue, then play refuses the entire show. The declared cue variants can express the same timing exclusivity that play checks.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: incompatible timing fields are independently optional
- confidence: sure

## Show-wide freeze after leaves generated cue ends in place
- where: src/show.ts:172 (playKind)
- scenario: A host places a 100 ms kind cue in a show and calls play with the documented OwnerSpec option freeze: 'after', leaving the cue's own freeze unset so it inherits. play still adds an end at 100 ms because it checks only cue.freeze. The scheduled out removes the voice where the same freeze written directly on the cue would keep its last frame until the show stops.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: generated cue placement ignores inherited freeze
- confidence: likely

## Snapshot throws on typed arrays created in another realm
- where: src/testing/deep.ts:13 (typedBaseOf)
- scenario: A browser patch library checks a subject carrying a Float32Array created by a same-origin iframe. ArrayBuffer.isView recognizes it, but none of its prototype ancestors is the local realm's typed-array prototype. The loop reaches null and Object.getPrototypeOf throws before the checker can read even a valid patch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: typed-array prototype walk assumes the local realm
- confidence: sure

## Deep checking silently accepts a copy that resets private class state
- where: src/testing/deep.ts:115 (equal)
- scenario: A patch follows the documented recipe for class-instance state, using a Counter with a private #count, an increment method in step, and an accessor read by at. Its custom clone mistakenly returns new Counter() without copying the count. checkPatch accepts the clone because the prototypes match and neither object exposes #count as an own property. Playback from a history copy restarts the counter.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: opaque class data falls through to structural comparison as if it were empty
- confidence: sure

## Files read

src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/testing/deep.ts
src/types.ts
src/warn.ts

<!-- done: 10 findings, files read: 9 -->
