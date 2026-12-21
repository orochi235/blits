## The first move after bounds disappear drops the pointer's travel
- where: src/fling.ts:189 (fling.follow)
- scenario: A resize removes the bounds while a drag is active. The pointer last held the subject at 1060 and then moves another 20 px before the next event. That event resets the pointer origin to its new position and samples 1060 without moving the subject. At scale 1 it should move to 1080. When the event is pointerup, the final travel is lost altogether.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: function
- cause: rebasing to the incoming pointer position before applying its delta
- confidence: sure

## Expanding a glide's bounds exposes the old elastic offset
- where: src/fling.ts:203 (fling.follow)
- scenario: Catch a glide at 1060 with an upper bound of 1000 and the default give of 120. The inverse-resistance origin is approximately 1218. If a resize expands the bound to 1400 before a stationary pointerup, the release sets the glide to 1218 even though 1060 already fits within the new bounds and the pointer never moved.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: function
- cause: the inverse-resistance origin survives changes to the edge that defined it
- confidence: sure

## A new vector track returns a scalar until its first sample
- where: src/fling/track.ts:70 (track.velocity)
- scenario: Create a typed track<[number, number]>() for a two-axis pointer and read its velocity before the first press to show the resting state. The declared result is a pair and the docs promise zero with fewer than two samples, but destructuring it throws because the result is the scalar 0.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: design
- cause: generic output shape is erased and the empty track assumes a scalar
- confidence: sure

## Glide bindings accept a home target they cannot use
- where: src/fling.ts:60 (FlingOptions)
- scenario: Add `home: 0` to the README's scalar glide binding to make it return to the top. The call typechecks because `home` is independent of the optional motion `to` method, but it throws during binding. The option should only typecheck for motions that can take a target.
- evidence: read
- severity: low
- fix: test/fling.test.ts
- size: design
- cause: the option type does not require the motion capability it depends on
- confidence: sure

## The default clone check flags ordinary global regex state as unequal
- where: src/testing/deep.ts:326 (equal)
- scenario: A patch initializes a global tokenizer regex and uses `exec` to advance its cursor before handing back the state. The default copy resets its nonzero `lastIndex` exactly as structuredClone does. The checker compares the copy to a snapshot that kept the original cursor and reports an unequal state. The default clone check should accept the documented structuredClone behavior while mutation and custom clone checks can still observe the cursor.
- evidence: read
- severity: medium
- fix: src/testing.ts, test/values/motion/testing-deep.test.ts
- size: function
- cause: preservation checks and structured clone checks use the same own-property comparison
- confidence: sure

## The default clone check rejects stable getters that structuredClone preserves as values
- where: src/testing/deep.ts:329 (equal)
- scenario: A patch's state includes `{ get speed() { return 12; } }`. The default clone gives it a data property with value 12, as structuredClone does. The snapshot retains the getter and equality rejects the two property kinds even with descriptor comparison disabled. checkPatch asks for a custom clone despite the default honoring its documented contract.
- evidence: read
- severity: low
- fix: src/testing.ts, test/values/motion/testing-deep.test.ts
- size: function
- cause: default clone validation compares accessor descriptors against materialized values
- confidence: sure

## Clone validation accepts changed boxed primitive values
- where: src/testing/deep.ts:278 (equal)
- scenario: A custom patch clone copies a legacy boxed numeric setting with `new Number(0)` in place of `new Number(12)`. Both objects have Number.prototype and no own properties, so the checker accepts the clone even though `valueOf()` now returns 0. The snapshot also lacks the internal boxed value because its shell is just an object with the same prototype.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: boxed primitive internal values are absent from the snapshot and comparison
- confidence: sure

## Clone validation accepts fixed views in place of length-tracking views
- where: src/testing/deep.ts:300 (equal)
- scenario: A patch uses `new Uint8Array(buffer)` over a four-byte resizable buffer and its clone uses `new Uint8Array(otherBuffer, 0, 4)` over a separately copied buffer with the same capacity and bytes. checkPatch accepts it, but growing the cloned buffer leaves the clone's view four bytes long while the original view would grow. The reference snapshot itself always constructs explicit-length views.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: view snapshots and comparisons retain current extent but lose length-tracking behavior
- confidence: sure

## A valid DataView can make checkPatch throw after its buffer shrinks
- where: src/testing/deep.ts:131 (viewOf)
- scenario: A patch keeps a DataView over a fixed window of a resizable scratch buffer, and shrinks the buffer below that window before returning state. The view can work again after the buffer regrows, and a custom clone can reconstruct it over independent storage. checkPatch snapshots the state before checking that callback, and the DataView byteOffset getter throws for the temporarily out-of-bounds view.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: snapshot assumes DataView metadata remains readable after a resize
- confidence: sure

## Sharing an empty growable buffer can pass the independence check
- where: src/testing/deep.ts:419 (sameStorage)
- scenario: A patch starts its shared byte storage at length 0 with a positive maxByteLength and clones it with structuredClone. The clone gets a different wrapper for the same storage. The checker sees capacity and contents match and skips the alias test because there are no bytes. When the original grows and writes, the clone sees the growth and the writes.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: the alias test requires an existing probe byte
- confidence: sure

## Distinct voice diagnostics silence each other when callers omit the kind
- where: src/warn.ts:17 (warnOnce)
- scenario: An anchored voice ends before its start and later has a weight signal that is positive outside its within ball, or produces the same warnings in the opposite order across moves. The placement and boundary checks both use the voice as their key and omit the kind, so only the first diagnostic is shown even though the two report different configuration problems.
- evidence: read
- severity: low
- fix: src/engine/time/place.ts, src/engine/mix/signals/bound-check.ts
- size: design
- cause: missing kind collapses different diagnostics into one bucket on a shared object
- confidence: sure

## The first small move snaps a caught glide to a hard edge
- where: src/fling.ts:158 (fling.down)
- scenario: With `give: 0` and an upper bound of 100, catch a glide at 120 as it springs back after a bounds resize. The press holds 120, but the first 1 px inward move jumps it to 100 even though its drag position is still 119. The documented catch behavior should avoid snapping a subject caught farther out until the drag brings it back in.
- evidence: read
- severity: medium
- fix: test/fling.test.ts
- size: function
- cause: zero give bypasses the outlying-catch path
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 12 findings, files read: 5 -->
