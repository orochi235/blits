## Stock numeric interpolation can miss its destination at weight one
- where: src/engine/fold/channels.ts:8 (lerpNumber)
- scenario: `sum().lerp(1e16, 1, 1)` returns 0 because the subtraction rounds away the 1. It should return the destination 1, as the same module promises by registering the function with `keepsEnds`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint evaluated through rounded subtraction
- confidence: sure

## Clamping a rest-less typed-array contribution mutates the delta
- where: src/engine/fold/fold.ts:198 (bound)
- scenario: Give the standalone fold a custom rest-less channel with bounds [0, 1] and a delta containing `new Float32Array([2])`. The first contribution keeps that exact array via `first`, then the final clamp writes 1 directly into the caller's delta. The clamped pose should contain 1 and the delta should still contain 2. The mix's general fold takes the same route.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: first contribution aliases writable typed array
- confidence: sure

## A kit key named __proto__ changes the standalone pose's prototype
- where: src/engine/fold/stack.ts:20 (fold)
- scenario: Build a valid kit with an own computed `['__proto__']` key and an array-valued channel with a rest. The fold initializes the key by assigning the array to an ordinary object, invoking the inherited prototype setter. The result should have an own pose field containing that array and an unchanged prototype.
- evidence: read
- severity: low
- fix:
- size: function
- cause: assigning user keys through inherited setter
- confidence: sure

## A positive weight below the off threshold leaves a missing channel latched on
- where: src/engine/fold/fold.ts:154 (apply)
- scenario: With band { on: 0.8, off: 0.2 }, a patch emits a label at weight 1, omits that label from its partial delta at weight 0.1, then emits it again at weight 0.5. The missing-label frame skips the band update, so the label reappears without the weight reaching 0.8 again. Crossing the voice's off threshold should clear the latch even while the patch omits the label.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing delta bypasses weight-driven band update
- confidence: sure

## Multiplicative channels round a small factor to zero at full weight
- where: src/engine/fold/channels.ts:85 (toward)
- scenario: Fold a factor of 1e-17 at full weight with `mul()`. Subtracting 1 rounds the difference to -1, so both the channel's scale and the scalar fast path contribute zero. A full-weight factor should be used verbatim. Stacking it with a gain of 1e17 should produce 1, but the zero factor makes the result 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cancellation in weight interpolation
- confidence: sure

## An unchanged infinite numeric rest never reports at rest
- where: src/engine/fold/fold.ts:34 (near)
- scenario: Set up a custom minimum channel whose identity is `Infinity`, with no voices playing. The folded value equals its rest, but `atRest` returns false because subtracting Infinity from Infinity produces NaN. An unchanged rest should report true.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tolerance check omits exact numeric equality
- confidence: sure

## A cyclic array rest overflows the stack during a rest check
- where: src/engine/fold/fold.ts:34 (near)
- scenario: Give a custom array channel a rest array whose only element refers to itself. With no voices, probing copies the outer array, then `atRest` compares the pose with the rest. The recursive comparison reaches the original cyclic array on both sides and keeps descending until it throws. It should recognize the matching rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: recursive array comparison descends into identical references
- confidence: sure

## Standalone fold passes an uncopyable class rest to a mutating fold
- where: src/engine/fold/stack.ts:25 (fold)
- scenario: Supply a custom channel with a class instance as its rest, a mutating `fold`, and no `copy`. The mix's cue rejects this configuration because its copier returns that same instance, but standalone fold passes the instance to the mutating fold. A fold that adds 1 to a rest field therefore changes the kit's rest from 0 to 1 and makes the next identical call start at 1. The standalone path should also reject this configuration before mutating the rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing copyability check for in-place channels
- confidence: sure

## An omitted delta field can contribute an inherited property
- where: src/engine/fold/stack.ts:33 (fold)
- scenario: Use a numeric `sum` channel named `toString` and fold a partial delta of `{}`. The lookup reads `Object.prototype.toString` and scales it as a number, producing NaN instead of leaving the field at its rest of 0. The mix's general path reads a declared slot from a partial delta the same way.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: reading an omitted field through the prototype
- confidence: sure

## A typed-array clamp can round its result back outside the bounds
- where: src/engine/fold/fold.ts:205 (bound)
- scenario: Fold a custom channel whose value is a `Uint8ClampedArray([200])` and whose bounds are [0, 127.5]. The clamp assigns 127.5 to the element, which rounds to 128. The returned value still exceeds the channel's upper bound even though 127 is representable inside it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: bound assignment can round outward
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts

<!-- done: 10 findings, files read: 3 -->
