## Direct pointer weights lose their spatial bound when given a function easing
- where: apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)
- scenario: Change a weight from `around(3)` to `around(3, { ease: u => u * u })` → the engine receives a wrapper with no carried ball, so it cannot bound the voice to the circle. Both forms have the same spatial support and should carry the circle to the voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: design
- cause: spatial identity and easing fault handling share one pass-through flag
- confidence: sure

## Stagger stamps mirror the delay pattern on right-to-left text
- where: apps/playground/src/blits/stamps.ts:87 (delaysOf)
- scenario: On a Hebrew stage with text `אבג`, use `s => 100 * s.col` → the stamp puts 200 ms in the left cell and 0 ms in the right cell. The stage has column 0 on the left, so its stamp should show the same left-to-right 0, 100, 200 ms pattern. The grid renderer places values in array order, while delaysIn returns them in logical subject order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject order passed to a screen-order grid
- confidence: sure

## Clearing the letters stage produces an invalid stagger stamp
- where: apps/playground/src/blits/stamps.ts:89 (delaysOf)
- scenario: Clear the editable text on a letters stage with a stagger expression → the preview returns a zero-column grid, and gridHeight divides one row by zero and emits Infinity as the SVG height. With no subjects there should be no grid stamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: zero-column grid emitted for an empty stage
- confidence: sure

## Combining a level and a pointer in one weight replays the old pointer position
- where: apps/playground/src/blits/expr.ts:210 (readsBy)
- scenario: Play with `s => level("strength")(s) * around(3)(s)` at a constant nonzero strength, move the pointer, then seek back to a frame with a saved weight. The engine reuses the recorded product for that subject, including the old distance factor. The documented pointer behavior on a scrub is to read the current circle position, while the level can replay its historical value.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/history/history.ts
- size: design
- cause: history records the combined signal output instead of its level input
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 4 findings, files read: 6 -->
