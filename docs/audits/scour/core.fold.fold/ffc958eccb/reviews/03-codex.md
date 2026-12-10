## Bounds are silently skipped for bigint typed arrays
- where: src/engine/fold/typed-bounds.ts:37 (clampIndexed)
- scenario: A replacement channel built with `{ ...last<BigInt64Array>(), bounds: [0, 10] }` contributes `BigInt64Array.of(-2n, 15n)`. The published pose still contains -2n and 15n. The channel contract applies bounds per array axis and both endpoints are representable in the same array type.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: bigint arrays are skipped before checking their elements
- confidence: sure

## A copied foreign-realm Date never compares as resting
- where: src/engine/fold/rest-equality.ts:30 (near)
- scenario: An app uses a Date from an iframe as a custom channel's rest, and supplies `copy: d => new iframeDate(d.getTime())` to preserve its realm. With no voices, probe publishes a fresh Date with the same timestamp, but atRest reports false. The Date comparison only runs when at least one operand inherits from the local Date prototype.
- evidence: read
- severity: low
- fix:
- size: function
- cause: local instanceof gates the Date brand check
- confidence: sure

## Copied binary and collection rests are reported as active
- where: src/engine/fold/rest-equality.ts:37 (near)
- scenario: A binary-valued channel rests at `new DataView(Uint8Array.of(0).buffer)`. Even with no voices, the fold publishes an independent view and atRest returns false because distinct DataViews never compare by their visible bytes. The same fallback misclassifies an unchanged plain-object rest containing a Map or Set, which the pose copier also duplicates.
- evidence: read
- severity: low
- fix:
- size: function
- cause: copied native values fall through to the plain-object test
- confidence: sure

## An array channel can report rest after a named field changes
- where: src/engine/fold/rest-equality.ts:24 (near)
- scenario: A custom channel stores samples as `number[] & { unit: string }` and preserves the enumerable unit field through copy and fold. A voice changes the unit from "px" to "%" while leaving the samples unchanged. AtRest returns true because the indexed branch only compares positions.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the indexed comparison bypasses enumerable array fields
- confidence: sure

## The merge shortcut drops named fields from an array contribution
- where: src/engine/fold/fold.ts:117 (merged)
- scenario: A weighted custom channel stores `number[] & { unit: string }`. Its copy preserves the rest's unit "px", scale returns the contribution with unit "%", and merge selects the scaled value. With equal-length numeric arrays, merged copies the new numbers into the output but leaves its unit at "px". The pose should carry the complete result of merge.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: the accumulator reuse check only considers indexed elements
- confidence: sure

## Bounded rest comparison can use a different endpoint from the published pose
- where: src/engine/fold/fold.ts:74 (restingValue)
- scenario: A channel accepts Float32Array or Float64Array, stores its rest as Float64Array.of(1), and uses its copy hook to publish Float32Array copies. With bounds [0, 0.8], an idle probe publishes the Float32 value just below 0.8. AtRest clamps a default Float64 copy to 0.8 and reports false because the difference exceeds its tolerance.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the bounded rest calculation bypasses the channel's copy hook
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts
<!-- done: 6 findings, files read: 4 -->
