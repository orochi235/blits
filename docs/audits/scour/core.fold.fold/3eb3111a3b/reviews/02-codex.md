## Reusing a probe output leaves an own property for a channel that should be absent
- where: src/engine/fold/fold.ts:301 (foldWith)
- scenario: Probe an active `last<string>()` label into a reusable pose, drop the voice, and probe into the same pose. `Object.hasOwn(out, 'label')` and `Object.keys(out)` still report the channel, while a fresh probe omits it. The public probe contract says the channel is absent once no voice contributes.
- evidence: read
- severity: low
- size: function
- cause: clearing the value leaves the property in place
- confidence: sure

## Rest comparison ignores symbol-keyed fields of plain values
- where: src/engine/fold/rest-equality.ts:28 (near)
- scenario: A custom channel uses an immutable plain value with an enumerable symbol key for its amount, rests at amount 0, and merges a patch to amount 1. Both values have no string keys, so `atRest` reports true for the active pose and the same comparison can stop a fade-at-rest patch while it still contributes.
- evidence: read
- severity: low
- size: line
- cause: Object.keys omits enumerable symbols
- confidence: sure

## Keys use the original vector interpolation after the channel's lerp is replaced
- where: src/engine/fold/channels.ts:31 (lerpInto)
- scenario: Before building a mix with lanes disabled, set `p.lerp = (a, b, u) => original(a, b, u * u)` on a stock `vec(2, sum())`. Cue linear keys from [0, 0] to [8, 8]. The midpoint goes through `intosOf` and the registered stock in-place interpolator, giving [4, 4] instead of the customized channel's [2, 2].
- evidence: read
- severity: medium
- size: function
- cause: the in-place interpolator registry checks channel identity only
- confidence: sure

## Bounded rest-less channels appear on fresh poses with no contribution
- where: src/engine/fold/fold.ts:188 (clamp)
- scenario: Probe a mix with `{ x: { ...last<number>(), bounds: [0, 1] } }` and no voices. `foldWith` initially leaves x absent, then `clamp` assigns undefined to it, so `Object.hasOwn(pose, 'x')` is true despite the public probe contract.
- evidence: read
- severity: low
- size: line
- cause: clamping writes back an absent value
- confidence: sure

## Folding into a custom merge result can overwrite a shared array
- where: src/engine/fold/fold.ts:98 (merged)
- scenario: A rest-less numeric-array channel's pure merge returns a shared canonical [0, 0] array when both inputs are [0, 0] and returns the second input otherwise. Three voices contribute [0, 0], [0, 0], then [1, 2]. The third merge writes [1, 2] into the canonical array from the second merge. Future users of the canonical value see the wrong result.
- evidence: read
- severity: medium
- size: function
- cause: merge results are assumed to be exclusively owned accumulators
- confidence: sure

## Fractional typed-array bounds clamp incorrectly on views from another realm
- where: src/engine/fold/typed-bounds.ts:28 (fitting)
- scenario: A custom channel's `copy` returns a Float32Array constructed in the iframe that owns the data. Its rest is [0] and its in-place fold writes 1. With bounds [0, 0.5], probing yields 0 because the foreign array misses the Float32 instanceof check and uses Math.floor. The representable nearest endpoint is 0.5. A foreign Float64Array falls into the same integer branch.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: typed-array classification depends on realm-local constructors
- confidence: sure

## Rest comparison treats distinct iframe DataViews as empty arrays
- where: src/engine/fold/rest-equality.ts:5 (indexed)
- scenario: An editor's custom DataView channel uses a view from its preview iframe as rest. A patch emits another view from that iframe with a changed byte. During fade at rest, both views pass indexed, both have an undefined length, and near compares zero elements and declares the changed patch at rest. Local DataViews correctly stay outside the indexed comparison.
- evidence: read
- severity: low
- size: function
- cause: the DataView exclusion uses a realm-local instanceof check
- confidence: sure

## Files read
src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts
<!-- done: 7 findings, files read: 4 -->
