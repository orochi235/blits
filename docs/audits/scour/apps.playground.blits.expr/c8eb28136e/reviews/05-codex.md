## A place expression can animate subjects outside the mix's voices
- where: apps/playground/src/blits/place.ts:28 (writePlaces)
- scenario: Enter the README's place example `(s, t) => [s.col + Math.sin(t / 500), s.row]` and use a pointer-weighted voice. Live playback rewrites the subject's plotting coordinates each frame. The Read Back panel's ahead trace uses the currently staged coordinates across the trace, so it misses the change in pointer weight as the subject moves. The motion should come from voices the engine can read at each score time, as CLAUDE.md requires for demos.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts, apps/playground/src/blits/compile.ts, apps/playground/README.md
- size: design
- cause: frame-driven position expressions bypass voices
- confidence: sure

## Giving a direct pointer weight an easing function removes its spatial bound
- where: apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)
- scenario: Change a voice's direct weight from `around(3)` to `around(3, { ease: u => u * u })`. The custom signal is left out of `bare`, so compilation hands blits a wrapper. The engine's `carried` lookup recognizes only the original signal, and subjects outside the circle lose the automatic voice bound. The playground README promises that a direct `around` weight keeps its bound, and the existing custom-ease test also requires thrown easing errors to be counted.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts, src/engine/mix/signals/around.ts
- size: design
- cause: fault wrapper loses spatial signal identity
- confidence: sure

## The stagger stamp puts right-to-left letters in the wrong columns
- where: apps/playground/src/blits/stamps.ts:91 (delaysOf)
- scenario: Set the stage text to Hebrew `אבג` and stagger by `s => s.col * 100`. The second step's grid renderer draws values left to right, but delaysOf supplies them in reading order, giving the cells 200, 100, 0 ms from left to right when the stage's cells have 0, 100, 200 ms.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: reading-order values passed to a screen-order grid
- confidence: sure

## An empty letter stage produces a stagger stamp with infinite height
- where: apps/playground/src/blits/stamps.ts:89 (delaysOf)
- scenario: Clear the text of a letter stage with a staggered voice. The stamp receives a grid with zero columns and one row. The grid renderer divides rows by columns and emits an SVG with infinite height and an invalid viewBox instead of leaving the stamp empty.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: zero-column grid
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 4 findings, files read: 6 -->
