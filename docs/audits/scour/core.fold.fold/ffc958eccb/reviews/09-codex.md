## Standalone fold gives a replacement merge a different first object than a mix does
- where: src/engine/fold/stack.ts:49 (fold)
- scenario: Use an optional plain-object channel whose merge keeps the first value when both contributions refer to the same choice object, and otherwise returns a conflict choice. Give two voices the same choice reference. The mix passes that reference as both merge arguments and keeps the choice. Standalone fold clones the first choice before merging and reports a conflict.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: line
- cause: standalone fold copies rest-less values at a different point from mix apply
- confidence: sure

## Bounds change bigint elements of plain arrays into numbers
- where: src/engine/fold/typed-bounds.ts:61 (clampIndexed)
- scenario: Fold a custom Channel<bigint[]> with bounds [0, 10] and a contribution [12n]. The comparison with 10 succeeds, but the fold publishes [10], so a consumer doing bigint arithmetic on the declared bigint[] throws. A BigInt64Array channel with the same value and bounds publishes 10n.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: bigint clamping is dispatched by container kind alone
- confidence: sure

## Rebuilding and probing one voice repeatedly in a frame grows its send log without a bound
- where: src/engine/fold/step-sends.ts:59 (logSend)
- scenario: Use history and the stateful handle-seek/probe sequence from test/frame.test.ts, then repeat the rebuilding seek and probe while the mix stays on the same frame. Each rebuild appends another triple even if the patch sends no events. The paused-frame trim keeps every row at the retained frame's sequence, and the time trim cannot move while the mix stays there. Seek restoration only reads the last count and last rebuild for a frame, so the discarded rebuilds still consume memory.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-frame coalescing excludes rebuild markers and counts superseded by a rebuild
- confidence: sure

## Rest comparison loses the relationship between a map key and another field
- where: src/engine/fold/rest-equality.ts:29 (near)
- scenario: A channel's rest is an object with a selected item and a Map keyed by that same item. The channel emits a pose with identical item fields and map entries, but the selected item is a different object from the map key. The consumer's map.get(selected) now misses, while atRest reports true. A normal copy of the rest preserves the shared identity and the lookup succeeds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: visited pairs permit one object to match several distinct objects
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 4 findings, files read: 6 -->
