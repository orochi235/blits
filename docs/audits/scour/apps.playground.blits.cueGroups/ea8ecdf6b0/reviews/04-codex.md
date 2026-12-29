## A direct custom pointer curve can leave a paused blend stuck at its old selector value
- where: apps/playground/src/blits/expr.ts:130 (compileIn)
- scenario: Use `around(4, { ease: u => u * level("gain")() })` as a two-member blend's selector. Pause and change the gain slider with the pointer stationary over a subject. The guarded signal returns before `readsBy` runs. It exposes a ball but no level reporter, so the engine's blend cache reuses the previous selector for the same frame and subject. The slider should change the blend immediately, as it does with a selector that reads the level through the ordinary compilation path.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts, src/engine/mix/signals/around.ts
- size: design
- cause: guarded pointer signals discard expression input dependencies to preserve spatial bounds
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/spans.ts

<!-- done: 1 findings, files read: 6 -->
