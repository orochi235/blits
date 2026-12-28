## The stagger stamp mirrors delays on right-to-left text
- where: apps/playground/src/blits/stamps.ts:87 (delaysOf)
- scenario: On a stage containing `אב`, use `s => s.index * 100` as the stagger. The rightmost letter starts first on the stage, but the stamp draws the first delay on the left because it receives the values in reading order. Each stamp cell should use the subject's screen column.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: reading order passed to a row-major renderer
- confidence: sure

## An empty text stage produces an invalid stagger stamp
- where: apps/playground/src/blits/stamps.ts:89 (delaysOf)
- scenario: Delete all the letters from a stage with a stagger while viewing its flow. The preview returns a zero-column grid, so the stamp calculates an infinite height and emits an SVG with infinite dimensions. With no subjects there should be no grid to draw.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: zero-column grid
- confidence: sure

## The documented placement animation runs as frame-loop math
- where: apps/playground/src/blits/place.ts:28 (writePlaces)
- scenario: Use the README's `(s, t) => [s.col + Math.sin(t / 500), s.row]` placement example. Before each sync the playground calls the formula itself and writes the animated positions, so the motion is not a voice the debug panel can see or control as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts, apps/playground/src/blits/compile.ts, apps/playground/README.md
- size: design
- cause: staging evaluates authored motion outside the mix
- confidence: sure

## A direct pointer weight loses its spatial bound when it uses a function easing
- where: apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)
- scenario: Set a voice's weight to `around(6, { ease: u => u * u })` on a large dot stage. The README says a direct `around` weight is handed to the mix with its spatial bound. This function easing leaves the signal out of `bare`, so the compiler hands the mix a wrapper that lacks the signal's bound and the voice takes the unbounded path.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/expr.ts
- size: design
- cause: callback fault protection drops the spatial bound
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 4 findings, files read: 6 -->
