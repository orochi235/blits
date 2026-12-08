## Numeric interpolation can miss a stop or overflow between finite stops
- where: src/engine/fold/channels.ts:8 (lerpNumber)
- scenario: Interpolating from 1e16 to 1 at progress 1 gives 0, despite the lerp being registered as preserving its endpoints. Interpolating from -1e308 to 1e308 halfway gives Infinity instead of 0 because the subtraction overflows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked endpoint subtraction
- confidence: sure

## Bounded rest-less typed array channels overwrite the source delta
- where: src/engine/fold/fold.ts:105 (merged), src/engine/fold/fold.ts:198 (bound), src/engine/fold/stack.ts:41 (fold)
- scenario: Fold a delta containing a Float32Array([2]) through `last<Float32Array>()`. The resulting pose shares the delta array, contrary to the standalone fold's documented ownership. With bounds [0, 1] added to the channel, the fold itself writes 1 into the caller's delta. Both the first contribution and a replacement can pass an aliased typed array to the clamp.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: plain-array-only copying before an indexed write
- confidence: sure

## An omitted constructor field is folded as a function
- where: src/engine/fold/stack.ts:33 (fold), src/engine/fold/fold.ts:152 (apply)
- scenario: Fold [{ x: 1 }] against a kit with numeric channels named x and constructor. Reading the omitted constructor gives Object.prototype.constructor, which is passed through numeric scale and turns the resting 0 into NaN. The general mix path does the same when a patch declares both fields and omits constructor from a particular delta.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited property counted as a contribution
- confidence: sure

## A __proto__ channel alters the pose's prototype
- where: src/engine/fold/stack.ts:25 (fold), src/engine/fold/fold.ts:310 (foldWith)
- scenario: A computed kit key ['__proto__'] with a vec rest assigns the cloned rest array through Object.prototype's setter. The standalone result and a fresh general mix pose inherit from the array and have no own __proto__ channel to enumerate or serialize.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: line
- cause: assignment to an inherited setter
- confidence: sure

## A standalone in-place fold can mutate a channel's class-instance rest
- where: src/engine/fold/stack.ts:25 (fold)
- scenario: A custom channel has a class instance as rest, an in-place fold that adds to one of its fields, and no copy callback. The mix refuses this channel for cueing, but standalone fold accepts it and passes the original rest to the callback because the default copy returns the instance unchanged. The next standalone fold starts from the accumulated value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing copyability check
- confidence: sure

## Full-weight multiplication can turn a nonzero factor into zero
- where: src/engine/fold/channels.ts:85 (toward), src/engine/fold/channels.ts:154 (foldNumber)
- scenario: At weight 1 a mul channel given a factor of 1e-17 should multiply by 1e-17. Subtracting 1 rounds the factor to -1 and adding 1 back yields zero, so a contribution can collapse a nonzero scale or gain completely. The standalone and optimized folds both use the cancelling expression.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cancellation at full weight
- confidence: sure

## A union of vector lengths is typed as only its smallest length
- where: src/engine/fold/channels.ts:308 (NumberTuple)
- scenario: Pass a value typed as 2 | 3 to vec(n, sum()). The tuple recursion stops at length 2 because 2 extends 2 | 3, so the returned channel is typed as holding only pairs even when n is 3. Valid triples are rejected and the declared length can disagree with the runtime value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: testing a tuple length against the entire union
- confidence: sure

## A self-referential array rest makes atRest overflow the call stack
- where: src/engine/fold/fold.ts:34 (near)
- scenario: Give a custom channel an array rest whose first element points back to the same array. Even with no voices cued, atRest compares the shallow-copied pose array to the rest, reaches the shared self-reference, and descends indefinitely instead of recognizing the unchanged rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: recursive array comparison without cycle handling
- confidence: sure

## Writing a fractional bound into a typed array can leave it outside the range
- where: src/engine/fold/fold.ts:198 (bound)
- scenario: A custom bounded Float32Array channel with bounds [0, 0.1] produces an axis value of 1. Clamping assigns 0.1, but the stored float is 0.10000000149011612, still greater than the upper bound. An integer typed array and a fractional lower bound can miss by much more, as with Int16Array and a lower bound of 0.5, which stores 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: assignment rounds the clamp result outside the interval
- confidence: sure

## A missing delta can leave a channel switched on through an off-threshold crossing
- where: src/engine/fold/fold.ts:153 (apply)
- scenario: Use a last channel with on 0.7 and off 0.3. A patch writes the channel at weight 0.8, omits it at 0.2, then writes it again at 0.5. The 0.2 read skips the channel before updating its band, so the value appears at 0.5 with the old on state even though the weight crossed off and has yet to cross on again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/gather.ts
- size: function
- cause: band transitions depend on a present value
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts

<!-- done: 10 findings, files read: 3 -->
