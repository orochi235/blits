## Bounds can replace nonnumeric entries in a mixed tuple with numbers
- where: src/engine/fold/typed-bounds.ts:79 (clampIndexed)
- scenario: A bounded `Channel<[number, string]>` stores an amount and a text label, with bounds [0, 1]. Folding [2, "2026"] produces [1, 1] because the comparison coerces the label to a number. It should clamp the numeric axis to 1 and preserve the label as a string.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: relational comparisons run before testing the entry's runtime type
- confidence: sure

## Clamping a frozen custom array passes an unregistered array to the channel's copy
- where: src/engine/fold/fold.ts:221 (bound)
- scenario: A bounded channel creates frozen numeric arrays and keeps calibration information in a WeakMap keyed by those arrays, as supported by the channel copy contract. With [0, 1] bounds and a contribution containing 2, the first custom copy preserves that metadata. The clamping path makes an ordinary array and passes it to the same copy callback. The callback cannot recover the calibration from that new key and can throw instead of publishing the clamped calibrated value.
- evidence: read
- severity: medium
- fix: src/engine/fold/typed-bounds.ts, src/types/channel.ts
- size: design
- cause: copying after clamping breaks the custom copier's identity-based input contract
- confidence: sure

## A copied rest containing a regular expression reports activity with no voices
- where: src/engine/fold/rest-equality.ts:51 (nativeNear)
- scenario: A custom channel has a plain-object rest containing a match rule such as `{ pattern: /^idle$/i }`. The default rest copy preserves the regular expression's source and flags in a new RegExp. With no voices, `atRest` compares that copy to the declared rest, reaches the unsupported native tag, and returns false for the neutral pose it just made.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rest comparison cannot compare a native value the pose copier clones
- confidence: sure

## A mutating fold can change callback state inside its declared rest
- where: src/engine/fold/blank.ts:41 (checkFold)
- scenario: Extend the mutable callable rest in test/engine/fold/stack.test.ts to a record such as `{ gain: Object.assign(() => {}, { count: 0 }) }`. A custom fold that increments `into.gain.count` passes validation with no copy because the outer record is copyable. The default copy shares its function, so the first probe mutates the declared rest and a second probe begins with the first probe's count. This callback carries data, which docs/decisions.md distinguishes from shared code.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: validation checks only the outer shape for a rest copied for mutation
- confidence: sure

## A copy failure during a probe into a sealed pose leaks the fold's pending copies
- where: src/engine/fold/take.ts:35 (closeLent)
- scenario: A host seals its pose to keep its fields fixed but writable. A rested object channel's custom copy accepts the rest and throws on a contribution during finalization. Cleanup attempts to delete the sealed field, throws a second error and skips truncating the global lent arrays and restoring the ambient index. The failed read masks the callback's error and leaves pending copies referenced after the probe ends.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a throwing cleanup runs before the fold bookkeeping is restored
- confidence: sure

## An atRest read that sees zero weight can leave a replacement switched on
- where: src/engine/fold/fold.ts:364 (foldWith)
- scenario: With lanes disabled, a `last<string>()` voice uses a live weight signal and a band with on 0.8 and off 0.2. A probe at weight 1 switches the voice on. Before the first `atRest` call on the mix, set the signal to 0 in the same frame. The dry read of the cached delta updates `this.w` to 0 while leaving the record's previous weight at 1. The fold returns a rest pose and skips clearing the band. When the signal comes back to 0.5, a live probe still admits the old replacement even though it should stay off until 0.8.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: band reset checks the last published weight while admission uses the weight just read
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/take.ts
src/engine/fold/typed-bounds.ts

<!-- done: 6 findings, files read: 6 -->
