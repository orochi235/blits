## Cached pointer easings can bypass rejection of mixed easing forms
- where: apps/playground/src/blits/pointer.ts:65 (Pointer.aroundIn)
- scenario: An authored weight expression evaluates `around(3, { steps: 2, linear: [0, 1] })` after creating `around(3, { linear: [0, 1] })` in the same mix. The cache key drops `steps` and returns the existing signal. In the reverse order the engine rejects the mixed forms. The expression should register the same error in either order.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: cache lookup precedes easing validation
- confidence: sure

## Custom span fits discard the skipped children's jump policies
- where: apps/playground/src/blits/expr.ts:241 (fitPlanOf)
- scenario: Author a code fit `(_span, _kids, plan) => ({ ...plan, skip: plan.skip.map(() => true), jump: plan.skip.map(() => "now") })` on a span with skippable queued children. The adapter drops `jump` before the engine gets the plan, so skipped children keep their places in the queue instead of jumping immediately as requested.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: fit snapshot omits an optional plan field
- confidence: sure

## Channel stamps round common halfway weights down
- where: apps/playground/src/blits/stamps.ts:31 (stampWeights)
- scenario: Author a voice weight of 0.15 or 0.35 and make it the strongest writer of a channel. Dividing by 0.1 yields a value just below 1.5 or 3.5, so the stamp uses 0.1 or 0.3 even though its nearest-tenth rounding is intended to round halfway weights up to 0.2 or 0.4.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stamps.ts
- size: line
- cause: division by an inexact decimal before rounding
- confidence: sure

## Place silently accepts a three-coordinate result
- where: apps/playground/src/blits/place.ts:30 (writePlaces)
- scenario: Author a place expression such as `s => [s.col + 1, s.row, 0]` when adapting a 3D position. The writer takes its first two entries and moves the subject. The place contract requires a two-number result, so this subject should keep its grid position.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/place.ts
- size: line
- cause: minimum length check accepts extra coordinates
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 4 findings, files read: 6 -->
