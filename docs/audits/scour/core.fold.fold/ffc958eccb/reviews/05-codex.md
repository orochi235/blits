## Using the subject as the probe output erases a vector before its patch reads it
- where: src/engine/fold/fold.ts:345 (foldWith)
- scenario: With lanes disabled, cue a patch for a subject with position [8, 3] that contributes the subject's position to a vec(2, sum()) channel. Call probe(subject, subject) after sync. The fold reuses the array from the output and zeros it before calling the patch, which now contributes [0, 0]. The patch should read [8, 3] before the result replaces the output.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: design
- cause: output arrays are used as accumulators before the last read of the inputs
- confidence: sure

## The default rest comparison treats arrays and typed arrays with identical elements as interchangeable
- where: src/engine/fold/rest-equality.ts:31 (near)
- scenario: Define a replacement-style custom channel over number[] | Uint8Array, with a rest of [0, 0], identity scale, merge returning the contribution, and a lerp choosing an endpoint. A patch supplies new Uint8Array([0, 0]). The pose now has a typed array with a buffer and fixed length, but atRest says it is still at an ordinary array rest. A host that skips resting pose updates misses the change of representation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the indexed fast path compares elements without checking the container kind
- confidence: sure

## Moving a pure merge result into an array accumulator can lose the channel's associated state
- where: src/engine/fold/fold.ts:112 (merged)
- scenario: A custom array channel uses a WeakMap to associate a unit with each numeric array, supplies copy to preserve that metadata, and uses pure replacement merge. Its scale returns a new tagged array in the contribution's unit. When that array and the rest accumulator have equal lengths, merged publishes the accumulator after moving only the numbers, so the output still has the rest's unit. Even when lengths differ, first copies the array without calling the channel's copy, so the result loses its unit altogether.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the merge result bypasses the channel's copy contract
- confidence: sure

## BigInt bounds can emit integers outside an infinite singleton range
- where: src/engine/fold/typed-bounds.ts:38 (clampBigInt)
- scenario: A custom BigInt64Array channel sets bounds to [Infinity, Infinity] and emits [1n]. The BigInt clamp maps both infinities to the respective storage endpoints and returns [1n]. There is no representable integer in that interval, so it should fail the same way as any other interval with no storable value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nonfinite endpoints are treated as unbounded without checking their sign
- confidence: sure

## Clockless and live folds give different ownership to a replacement object
- where: src/engine/fold/fold.ts:212 (apply)
- scenario: Use last<{ text: string }>() for an optional label and a stateless patch that returns the same label object on every sample. Mutating the label in a live probe's result changes the patch's object and subsequent probes. The clockless fold of the same delta copies the label, and the patch library guide promises copies of plain pose objects during composition. Pure merges that return a plain object from a later contribution have the same problem through merged.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: first copies arrays and views but passes plain objects through
- confidence: sure

## Rest comparison misses when two fields stop sharing an object
- where: src/engine/fold/rest-equality.ts:95 (visited)
- scenario: A custom channel stores a selection with primary and current pointing at the same item at rest. A replacement contribution gives those fields distinct item objects that have equal fields. The pose now represents two independently editable items and an identity check can distinguish them, but atRest still returns true because both comparison pairs match by fields. A copy of the rest preserves the link, so comparing reference topology can distinguish this contribution from a copy of the neutral selection.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the cycle guard allows one object to match multiple distinct objects
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 6 findings, files read: 6 -->
