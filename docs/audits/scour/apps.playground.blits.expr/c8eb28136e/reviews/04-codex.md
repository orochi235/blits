## Custom span fits silently lose their skip jump policy
- where: apps/playground/src/blits/expr.ts:241 (fitPlanOf)
- scenario: A custom fit returns a plan with its second child skipped and `jump: [undefined, 'now']` under a queued span. The validated plan omits `jump`, so that child keeps its queued position instead of jumping immediately without holding back the next child.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: plan snapshot omits an optional field
- confidence: sure

## Placement accepts three coordinates despite the documented two-coordinate fallback
- where: apps/playground/src/blits/place.ts:29 (writePlaces)
- scenario: An author pastes a 3D position formula such as `s => [s.col + 1, s.row, 0]` into the placement field. Both the stage and pointer geometry use the first two coordinates and move the dot. The playground README says an answer other than two finite numbers keeps its grid place.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/place.ts
- size: line
- cause: minimum-length check in place of exact arity
- confidence: sure

## Scrubbing can replay an old pointer weight after the pointer moves
- where: apps/playground/src/blits/pointer.ts:77 (Pointer.aroundIn)
- scenario: With lanes disabled, run a direct `around(5)` weight with the pointer over a dot, let its weight be sampled, move the pointer one dot away, then seek back to the sampled frame in the debugger. The playground README promises the weight at the pointer's current location. Marking the circle reader as an input lets the transport's input history restore the previously sampled weight of 1, which the fold uses ahead of evaluating the current circle at 0.8.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts, apps/playground/src/blits/pointer.ts
- size: design
- cause: spatial change tracking also opts pointer weights into input history
- confidence: likely

## A radius computed per dot exhausts the pointer cache during one stage read
- where: apps/playground/src/blits/pointer.ts:69 (Pointer.aroundIn)
- scenario: On the 48-by-20 bounded-glow stage, an authored weight such as `s => around(3 + s.index / 1000)(s)` gives every dot a positive radius. Once 128 radii have been read, new radii throw and the compiled weight falls back to zero even on a dot next to the pointer. Which dots still work depends on which subjects were probed first.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: cache capacity doubles as a lifetime limit on valid radii
- confidence: sure

## A weight of 0.15 is stamped at the lower tenth
- where: apps/playground/src/blits/stamps.ts:32 (stampWeights)
- scenario: A channel's strongest voice has the authored weight 0.15. Dividing by 0.1 gives 1.4999999999999998, so its stamp is drawn at 0.1. Rounding this midpoint to a tenth with the function's half-up convention should give 0.2.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stamps.ts
- size: line
- cause: division by an inexact decimal step before rounding
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
<!-- done: 5 findings, files read: 6 -->
