## Clamping a frozen channel value loses its channel-owned metadata
- where: src/engine/fold/fold.ts:221 (bound)
- scenario: Combine the two documented custom-copy patterns exercised in test/engine/fold/take.test.ts. The channel's copy freezes the array and carries its unit tag from a WeakMap keyed by the source array. Fold a tagged value in a bounded channel with an axis above the upper bound. The result is still frozen and clamped, but its unit tag is lost. The clamped pose should retain the tag just as it does when no axis needs clamping.
- evidence: read
- severity: medium
- fix: src/engine/fold/typed-bounds.ts, src/types/channel.ts
- size: design
- cause: the final channel copy receives a generic intermediate array that has no channel metadata
- confidence: sure

## A required mean channel can be absent from the returned pose
- where: src/engine/fold/stack.ts:19 (fold)
- scenario: Build `kit<{ x: number }>({ x: mean() })` and call `fold(channels, []).x.toFixed()`. This typechecks, but there is no rest or contribution, so the field is absent and the method call throws. The same omission occurs in an idle mix. The kit or pose type should require treating this field as optional.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/mean.ts
- size: design
- cause: the optional-field constraint covers branded last channels only
- confidence: sure

## A copied regular expression prevents an idle custom channel from resting
- where: src/engine/fold/rest-equality.ts:51 (nativeNear)
- scenario: Use a custom channel with a plain-object rest such as `{ filter: /visible/i }`, an identity scale and a merge that selects the contribution. With no voices playing, a probe copies the rest, including its RegExp. Comparing the emitted pose with rest reaches the native comparison's default branch for the two distinct regular expressions and returns false. The idle pose should compare equal to its own rest.
- evidence: read
- severity: low
- size: function
- cause: missing value comparison for a supported nested native copy
- confidence: sure

## A rest-bearing channel cannot write over an inherited getter in an output pose
- where: src/engine/fold/fold.ts:335 (foldWith)
- scenario: Use the getter-based output pattern exercised for rest-less channels in test/engine/fold/stack.test.ts, but with `kit<{ x: number }>({ x: sum() })` and `class Out { get x() { return 10; } }`. Call `probe(subject, new Out())` with lanes disabled. Resetting the channel to its rest throws because ordinary assignment hits the inherited getter with no setter. The probe should be able to put its own folded field on the output, as on the rest-less path.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts, src/engine/lanes/pull/copyout.ts
- size: function
- cause: the rest reset assigns through inherited descriptors
- confidence: sure

## Masking an absent inherited channel includes it in a pose spread
- where: src/engine/fold/blank.ts:80 (clearAbsent)
- scenario: Probe a mix with an idle `last<string>()` channel into a class output with an inherited `get label() { return 'idle'; }`, following the existing getter-output tests. The returned field reads as undefined, but `{ label: 'previous', ...out }` now clears the previous label. Spreading a fresh probe leaves the previous label in place because the channel has no contribution. The two probe forms should both omit the absent channel from enumerable pose fields.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts, src/engine/lanes/pull/copyout.ts
- size: function
- cause: an absence mask is enumerable like a contributed field
- confidence: sure

## Bounds can turn a string array element into a number
- where: src/engine/fold/typed-bounds.ts:75 (clampIndexed)
- scenario: Add bounds `[0, 1]` to a `last<[number, string]>()` channel carrying a numeric level and a display label. Fold `[0.5, '2026']`. The relational check accepts the numeric-looking label as above the bound and replaces it with the number 1. Reading the label with `toUpperCase()` typechecks and throws. Numeric bounds should leave the label alone or reject this channel shape at the type boundary.
- evidence: read
- severity: low
- size: line
- cause: relational bounds coerce non-numeric array elements
- confidence: sure

## Two fields can both get the last value from a channel's merge scratch object
- where: src/engine/fold/take.ts:60 (take)
- scenario: Use a custom channel on two object fields. Its merge returns the sum in a reusable plain object with a numeric n field, and its copy makes a fresh object. Fold a delta writing n = 2 to the first field and n = 7 to the second. The second merge overwrites the first result before closeLent copies either, so both fields end up at 7. Each field should receive the result of its own merge.
- evidence: read
- severity: medium
- size: design
- cause: a mutable merge result stays borrowed across independent channel merges
- confidence: sure

## A reused output bypasses a custom copy installed after mix construction
- where: src/engine/fold/fold.ts:325 (foldWith)
- scenario: Combine the post-construction channel customization in test/engine/fold/stack.test.ts with the WeakMap-backed copy and fold in test/engine/fold/channels.test.ts. Construct a lanes-disabled mix with vec(2, sum()), install the custom copy and fold, and probe into an ordinary output holding [0, 0]. The cached reuse decision writes into an array the copy never registered, yielding NaN with that test's arithmetic. The installed copy should make the array given to fold.
- evidence: read
- severity: medium
- size: line
- cause: array reuse eligibility outlives the callbacks on which it depends
- confidence: sure

## pose() keeps the old copy callback after a channel is customized
- where: src/engine/fold/blank.ts:29 (blanks)
- scenario: Construct a mix with a stock vector and then install the WeakSet-tagging channel copy used in test/engine/lanes/pull/copyout.test.ts. The mix's pose() still makes untagged arrays with the original copy. The standalone fold with no deltas uses the installed copy. Both should use the current rest-copy arithmetic.
- evidence: read
- severity: low
- size: function
- cause: blank poses capture the copy callback at mix construction
- confidence: sure

## Rest comparison ignores whether two fields share the same object
- where: src/engine/fold/rest-equality.ts:96 (visited)
- scenario: A custom route channel has a plain-object rest whose start and end reference the same coordinate object. A contribution has equal coordinates in two separate objects. The probe returns separate endpoints but atRest says true. Code moving one endpoint can distinguish the poses, and a copy of the rest preserves the shared endpoint.
- evidence: read
- severity: low
- size: function
- cause: visited pairs break cycles without requiring consistent object correspondence
- confidence: sure

## Rest comparison equates plain arrays with typed arrays
- where: src/engine/fold/rest-equality.ts:31 (near)
- scenario: A custom channel accepts either a plain number array or a Uint8Array and rests at [0]. A replacement contribution of Uint8Array.of(0) gives a typed-array pose but atRest reports true. A host using rest to skip delivery misses the change to fixed-width buffer storage.
- evidence: read
- severity: low
- size: line
- cause: indexed comparison checks only elements and length for ordinary arrays and typed views
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/take.ts
src/engine/fold/typed-bounds.ts

<!-- done: 11 findings, files read: 6 -->
