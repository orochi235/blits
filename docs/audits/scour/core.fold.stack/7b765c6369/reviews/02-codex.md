## Standalone fold types an absent last value as a required value
- where: src/engine/fold/stack.ts:16 (fold)
- scenario: Use `kit<{ label: string }>({ label: last<string>() })` and call `fold(channels, []).label.toUpperCase()`. The call typechecks and throws because the folded label is undefined. The standalone API documents the missing value and should require callers to handle it.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: kit and return types erase which channels have no rest
- confidence: sure

## A nested read during rest copying can overwrite the lane choice for the outer fold
- where: src/engine/fold/fold.ts:249 (folded)
- scenario: Use a lane-backed numeric voice and a custom channel whose `copy` calls `probe` for a different, newly seen subject, with a reentry guard. Read an established subject through a fold that uses the default output, such as the fallback fold for a `from: 'current'` voice before it has a saved pose. The outer `linked` selects lanes, then `this.pose()` runs the copy callback, and the nested probe selects the general path. The outer fold reads that false flag with its own chain and can resample lane contributions instead of taking the established subject's filled lane values.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: line
- cause: shared lane choice read after invoking channel callbacks
- confidence: likely

## A nested class instance loses its methods in a copied fold rest
- where: src/engine/fold/blank.ts:38 (checkFoldCopy)
- scenario: Define a custom channel with plain-object rest `{ counter: new Counter() }` and a documented in-place `fold` that calls `into.counter.add(v.counter)`. The copy check accepts the plain outer rest. The default copy uses structured cloning, which strips the nested counter's prototype, so the first contribution throws when it calls `add`. The channel should receive a usable rest copy or be asked for a custom copier when validated.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: copy validation checks only the root object
- confidence: sure

## Standalone fold documents replacement for rest-less channels that still merge
- where: src/engine/fold/stack.ts:10 (fold)
- scenario: Use `vec([sum(), last<number>()])` for a pair and fold `[2, 10]` and `[3, 20]` at full weight. The vector has no rest, so the standalone docs promise the last delta, `[3, 20]`. Both standalone fold and the mix merge the two admitted deltas axis by axis, producing `[5, 20]`.
- evidence: read
- severity: low
- size: line
- cause: docs describe stock last arithmetic as a rule for all rest-less channels
- confidence: sure

## Bounds can reject a representable value in a typed array from another realm
- where: src/engine/fold/fold.ts:195 (bound)
- scenario: A host's custom bounded channel composes samples by returning a fresh `Float64Array` from a same-origin iframe. With bounds `[0.25, 0.75]` and a merged element of 1, the result should clamp to 0.75. The array passes the indexed check, but the `instanceof Float64Array` test in the clamping path fails across realms. The integer fallback stores 0 and throws that no value fits.
- evidence: read
- severity: low
- fix: src/engine/fold/typed-bounds.ts
- size: function
- cause: realm-sensitive typed-array classification
- confidence: sure

## Folding a last value drops the named fields of an array
- where: src/engine/fold/fold.ts:96 (merged)
- scenario: Use `last<number[] & { unit: string }>()` for a sample array with its unit attached by `Object.assign`. After folding two contributing samples of equal length, the output carries the second sample's elements but has no `unit`, even though the channel replaces the whole value and its output type still promises the field. A single contribution loses the field in `first` too.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: array copy and reuse preserve indexed elements only
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts

<!-- done: 6 findings, files read: 4 -->
