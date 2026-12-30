## A copied regular expression can make an empty mix report that it is active
- where: src/engine/fold/rest-equality.ts:51 (nativeNear)
- scenario: Give a custom channel a plain-object rest such as `{ pattern: /draft/i }`, with a scale and merge for the channel. With no voices, the pose contains a copy of that rest, including a distinct RegExp. The equality walk reaches the two RegExps and returns false, so `atRest` rejects the pose made entirely from rest values.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: native rest comparison omits RegExp
- confidence: sure

## Clamping a frozen array loses metadata preserved by the channel's copy
- where: src/engine/fold/fold.ts:221 (bound)
- scenario: Combine the custom array examples in `test/engine/fold/take.test.ts`: `copy` transfers the array's unit from a WeakMap and freezes the result, and the channel has bounds [0, 2.5]. Fold a tagged [2, 3]. The first copy keeps the tag, but clamping makes a generic mutable array, then calls the channel's copy with that untagged array. The result is frozen and contains [2, 2.5], but its unit is gone.
- evidence: read
- severity: medium
- fix: src/engine/fold/typed-bounds.ts, src/types/channel.ts
- size: design
- cause: clamped reconstruction loses the source array's identity
- confidence: sure

## A rested channel cannot probe into a getter-only output that a rest-less channel accepts
- where: src/engine/fold/fold.ts:335 (foldWith)
- scenario: Follow the class-output pattern in `test/engine/fold/stack.test.ts`, with `class Output { get x(): number { return 7; } }` and a kit with `x: sum()`. Probe into `new Output()` with no voices and lanes disabled. Initializing the rest by assignment throws on the inherited getter. The rest-less path already knows how to shadow an inherited getter with a writable own field.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: function
- cause: only rest-less initialization handles inherited accessors
- confidence: sure

## Bounds replace numeric-looking text in plain array channels
- where: src/engine/fold/typed-bounds.ts:76 (clampIndexed)
- scenario: Fold a `last<[number, string]>()` channel with bounds [0, 100] and a delta of [120, '2026'], where the second field is a display label. The numeric bounds coerce '2026' in the comparison and replace it with the number 100. The pose should hold [100, '2026'] and retain the declared tuple type. The bounded rest check in `fold.ts` already tests the element's type before comparing it against the bounds.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unchecked cast treats nonnumeric elements as numeric
- confidence: sure

## A failed cleanup can leave the lending stack holding channels permanently
- where: src/engine/fold/take.ts:37 (closeLent)
- scenario: Probe into a sealed output with an existing writable field for a rested object channel. Its custom copy accepts the rest and throws for the selected contribution, which is lent until the fold ends. The cleanup tries deleting the nonconfigurable field and throws again before restoring the stack lengths or the ambient start. An unrelated subsequent fold starts after the abandoned entries, so the shared stack keeps the failed channel and repeated failures can grow it.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: function
- cause: fallible pose cleanup precedes stack restoration
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/take.ts
src/engine/fold/typed-bounds.ts

<!-- done: 5 findings, files read: 6 -->
