## Standalone fold changes the identity of rest-less object contributions between merges
- where: src/engine/fold/stack.ts:49 (fold)
- scenario: Use a rest-less object channel whose merge treats two contributions naming the same object as one contribution, and pass two deltas carrying the same plain object. The standalone fold clones the first contribution before merge, so the channel sees two different objects. The mix's general fold gives merge the original plain object on both sides.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: function
- cause: different ownership rules for rest-less accumulators
- confidence: sure

## Rest comparison treats arrays and typed arrays as interchangeable
- where: src/engine/fold/rest-equality.ts:31 (near)
- scenario: A custom channel accepts both editable number arrays and Float32Array values and uses [0, 0] as its rest. A folded Float32Array of two zeroes is reported as rest even though the host can distinguish its fixed-width storage and representation. The comparison also collapses different typed array classes with the same elements.
- evidence: read
- severity: low
- fix:
- size: line
- cause: indexed comparison skips array kind
- confidence: sure

## A live rest-less object pose exposes the patch's object
- where: src/engine/fold/fold.ts:212 (apply)
- scenario: Cue a last channel whose delta refers to a plain object such as { color: 'red' }. A caller who edits the object returned by probe edits the same object held by the patch, and a later probe can read that edit. The patch library guide promises a copy for plain objects in a folded pose. The first contribution goes through first(), which returns a plain object by reference. Later plain-object results go through the same helper in merged().
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: fold publication only copies indexed values and views
- confidence: sure

## Rest comparison misses changes in shared references
- where: src/engine/fold/rest-equality.ts:30 (near)
- scenario: A custom channel has a plain-object rest whose start and end refer to the same point, and produces a value with two separate points at those same coordinates. The default comparison reports rest because both pairs compare equal independently. Copying preserves the rest's shared reference, so a host can distinguish the new value with start === end, or by editing one point and observing the other.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pair tracking permits one object to match multiple objects
- confidence: sure

## Bounds change clamped BigInt tuple elements to numbers
- where: src/engine/fold/typed-bounds.ts:65 (clampIndexed)
- scenario: A custom bounded channel of bigint tuples has rest [0n] and emits [12n] with bounds [0, 10]. Folding compares the bigint to the numeric endpoint successfully, then stores the number 10 instead of 10n. The returned tuple no longer supports bigint arithmetic at that index. The bigint branch only handles typed arrays.
- evidence: read
- severity: low
- fix:
- size: function
- cause: numeric endpoints written directly to plain bigint arrays
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 5 findings, files read: 6 -->
