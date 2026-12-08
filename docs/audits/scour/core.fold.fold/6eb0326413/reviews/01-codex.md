## Standalone fold loses a channel literally named __proto__
- where: src/engine/fold/stack.ts:25 (fold)
- scenario: Pass `fold({ ['__proto__']: sum() }, [{ ['__proto__']: 5 }])`. The plain pose object's inherited prototype setter ignores the numeric rest and folded value, so reading the result's own channel yields no value instead of 5.
- evidence: read
- severity: low
- fix:
- size: line
- cause: channel initialization invokes an inherited setter
- confidence: sure

## Standalone fold treats inherited properties in a partial delta as contributions
- where: src/engine/fold/stack.ts:33 (fold)
- scenario: `fold({ toString: sum() }, [{}])` reads the inherited Object.prototype.toString function as a delta. Multiplication produces NaN instead of leaving the channel at rest 0. The mix's general fold has the same lookup when a patch declares toString in writes but omits it from a frame's delta.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: line
- cause: delta lookup accepts inherited properties
- confidence: sure

## Clamping a rest-less typed array writes into the caller's delta
- where: src/engine/fold/fold.ts:198 (bound)
- scenario: Give a rest-less last-style channel Float32Array values and bounds [0, 1], then fold a delta holding Float32Array.of(2). The first-value path retains the typed array and clamping changes the input element to 1. Adding a second delta has the same problem for the second input because merged also returns typed arrays by reference. The pose should be clamped independently of the deltas.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: first and replacement value copies only cover plain arrays
- confidence: sure

## Stock numeric interpolation can miss the far stop
- where: src/engine/fold/channels.ts:8 (lerpNumber)
- scenario: `sum().lerp(1e16, 1, 1)` returns 0 because subtracting 1e16 rounds away the 1. The endpoint is supposed to return 1, as paths that honor the kept-ends registration do.
- evidence: read
- severity: low
- fix:
- size: line
- cause: difference-based interpolation without exact endpoint handling
- confidence: sure

## A sparse patch can leave its rest-less channel switched on across the off threshold
- where: src/engine/fold/fold.ts:153 (apply)
- scenario: With lanes disabled and a band of on 0.7 and off 0.3, a patch returns a label at weight 0.8, omits the label at weight 0.2, then returns it at weight 0.5. The label appears again because the omitted frame skipped the band update and the positive weight skipped unband. The weight had already crossed the off threshold and has yet to cross the on threshold again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing value skips the weight-driven band transition
- confidence: sure

## A copied object rest makes an idle mix report activity
- where: src/engine/fold/fold.ts:52 (restsAt)
- scenario: A custom channel has a plain object rest such as `{ gain: 0 }` and the mix has no active voices. The fold copies that rest into the pose. The rest check compares the objects by identity, so atRest returns false even though the pose consists entirely of the channel's rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: object rest comparison ignores the fold's copy
- confidence: sure

## A cyclic array rest overflows the rest comparison
- where: src/engine/fold/fold.ts:38 (near)
- scenario: A custom channel uses an array containing itself as its rest. Calling atRest on the idle mix compares the copied array with the rest and recursively revisits the self-reference until it throws RangeError. The channel is already at rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: recursive array comparison has no cycle guard
- confidence: sure

## Files read
src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts

<!-- done: 7 findings, files read: 3 -->
