## Compiled fits discard the plan's skip placement
- where: apps/playground/src/blits/expr.ts:241 (fitPlanOf)
- scenario: A span fit returns a valid plan with one skipped child and jump set to ['now']. The compiled fit strips jump, so the engine keeps the skipped child's place in the span's order instead of jumping it immediately. Returning the supplied plan also loses jump decisions made earlier.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete FitPlan reconstruction
- confidence: sure

## The fit draft shares the caller's jump array
- where: apps/playground/src/blits/expr.ts:253 (compileFit)
- scenario: Put a code step after Conclude in a span whose skipped child has a floor beyond the remaining budget, so the fit pipeline keeps going. The code step checks Array.isArray(plan.jump), changes plan.jump[0] from 'floor' to 'now', and throws. The fallback returns the incoming plan with the changed jump still in it, so the child jumps immediately despite the failed step.
- evidence: read
- severity: low
- fix:
- size: line
- cause: optional plan array omitted from draft copy
- confidence: sure

## Place accepts arrays with extra coordinates despite the grid fallback contract
- where: apps/playground/src/blits/place.ts:30 (writePlaces)
- scenario: Paste a three-coordinate placement such as `(s, t) => [s.col + 2, s.row, 0]` into the Place editor. The first two coordinates move the subject, though the documented fallback for an answer other than two finite numbers is to keep its grid place.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum-length test in place of pair validation
- confidence: sure

## A direct pointer weight loses the engine's implicit spatial bound
- where: apps/playground/src/blits/pointer.ts:77 (Pointer.aroundIn)
- scenario: Choose the built-in `around(5, { ease: "ease-out" })` weight on a dots stage. The cache returns an input wrapper, while the engine's carried-ball lookup checks the weight function itself. The voice runs unbounded even though the documented direct `around` form is meant to carry the circle as its bound.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/around.ts
- size: design
- cause: ball metadata stays on a different function from the returned weight
- confidence: sure

## Distinct radii can permanently exhaust a live mix's pointer cache
- where: apps/playground/src/blits/pointer.ts:70 (Pointer.aroundIn)
- scenario: Author `s => around(1 + s.index / 100)(s)` on a 16-by-16 grid to vary the falloff by dot. The first 128 distinct radii fill the cache, and the remaining dots' valid radii throw and fall back to zero. The rejected radii stay unusable until a rebuild, even if earlier radii are never read again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: lifetime cap rejects reads instead of bounding retention independently of them
- confidence: sure

## Stamp weights round some exact decimal midpoints down
- where: apps/playground/src/blits/stamps.ts:32 (stampWeights)
- scenario: Give a sole writer weight 0.15. Dividing by the binary approximation of 0.1 produces 1.4999999999999998, so the stamp draws at 0.1. Nearest-tenth rounding with the upward tie convention of Math.round should draw at 0.2.
- evidence: read
- severity: low
- fix:
- size: line
- cause: division by an inexact quantization step before midpoint rounding
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 6 findings, files read: 6 -->
