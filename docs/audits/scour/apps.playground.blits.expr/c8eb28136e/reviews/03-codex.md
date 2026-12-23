## Custom fits discard skipped-child jumps
- where: apps/playground/src/blits/expr.ts:241 (fitPlanOf)
- scenario: A custom fit returns a plan with one child skipped and `jump: ['now']`, or passes through that field from an earlier fit step → the compiled fit drops `jump`, so the skipped child keeps its place in the span's order instead of jumping immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plan snapshot omits the optional jump field
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 1 findings, files read: 6 -->
