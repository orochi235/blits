## A direct pointer weight loses the level inputs used by its custom curve
- where: apps/playground/src/blits/expr.ts:130 (compileIn)
- scenario: Set a group's weight to `around(5, { ease: u => u * level("amount")() })`, pause, and move the amount slider while a subject is inside the circle. The custom curve is captured and returned early as a bare spatial signal. The owner caches that signal's weight for the frame without an input revision, so rereading the paused frame can keep the old weight. A level change must invalidate the cached weight while preserving the circle.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: design
- cause: spatial signal preservation bypasses dependency registration
- confidence: sure

## A throwing blend selector plays its first member at full weight
- where: apps/playground/src/blits/expr.ts:196 (compileNumberSignal)
- scenario: Give a two-member blend visibly different poses and set its selector to `s => { if (s.col === 0) throw Error("missing sample"); return 1; }`. The fault is recorded for the first column, but its fallback selector value of 0 means the first member's full share. The README says a throw inside a returned signal rests that call, so the affected column should receive no contribution from the blend.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueBlend.ts, src/engine/mix/signals/blend.ts
- size: design
- cause: weight fallback reused as a selector position
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/spans.ts

<!-- done: 2 findings, files read: 6 -->
