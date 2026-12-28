## Stagger stamps place right-to-left letters in the wrong cells
- where: apps/playground/src/blits/stamps.ts:87 (delaysOf)
- scenario: Set the letters stage to Hebrew text such as `אבג` and stagger with `s => 100 * s.col`. The stage's leftmost letter has a 0 ms delay, but the stamp shades it at 200 ms because the delay array is in reading order and the grid renderer consumes it left to right. A target selecting `s.col === 0` likewise lights the rightmost stamp cell.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: reading-order delays passed to a spatial grid
- confidence: sure

## Clearing the letters stage gives the stagger stamp infinite height
- where: apps/playground/src/blits/stamps.ts:89 (delaysOf)
- scenario: Clear the stage text in Composition Controls while a voice has a stagger such as `s => s.index * 40`. The editor accepts the empty text and the stamp receives zero columns and one row. The grid renderer divides rows by columns, yielding infinite layout height and an SVG with infinite dimensions. An empty stage should omit the stamp or render a finite empty state.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: zero-column stage passed to grid renderer
- confidence: sure

## The stagger stamp and player capture different initial levels
- where: apps/playground/src/blits/stamps.ts:60 (previewScopeOf)
- scenario: Give level `gap` an initial value of 10 and a recorded move to 30 at 0 ms. Use stagger `(() => { const gap = level("gap")(); return s => s.index * gap; })()` on a three-dot stage. The stamp evaluates the factory against 30 and shows 0–60 ms. The player's compile evaluates that same factory against 10 before its first staging call, so the voice uses 0–20 ms even after the level is set to 30. Both compilations should capture the same starting value.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts, apps/playground/src/blits/player.ts
- size: function
- cause: preview and player stage initial levels on opposite sides of expression compilation
- confidence: sure

## Reusing a steps options object can poison the pointer curve cache
- where: apps/playground/src/blits/pointer.ts:114 (Pointer.aroundIn)
- scenario: A pointer expression keeps a writable `{ steps: 2 }` shape in its closure, calls `around(3, { ease: shape })`, then changes the step count to 4 and calls again. Both shapes typecheck as easings. The cache builds a key for four steps, but the engine looks up the same shape object by identity and returns the previously built two-step curve. A later expression using a freshly created `{ steps: 4 }` on that same mix now gets two steps too. A fresh four-step shape should produce four steps regardless of previous options objects.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: value-keyed cache filled by an identity-keyed curve builder
- confidence: sure

## A direct pointer weight loses its spatial bound when it uses a function ease
- where: apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)
- scenario: On a large dots stage, set a voice's weight to `around(2, { ease: u => u * u })`. The README says a directly returned `around` bounds the voice, as `around(2, { ease: "ease-in" })` does. Function eases bypass the bare-signal path, so the compiler wraps the weight and the engine's direct signal lookup never finds the ball. The voice loses spatial pruning even though the eased signal is still zero outside the same radius.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: guarding custom easing at the weight boundary hides the carried ball
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts  
apps/playground/src/blits/expr.ts  
apps/playground/src/blits/place.ts  
apps/playground/src/blits/pointer.ts  
apps/playground/src/blits/stagger.ts  
apps/playground/src/blits/stamps.ts

<!-- done: 5 findings, files read: 6 -->
