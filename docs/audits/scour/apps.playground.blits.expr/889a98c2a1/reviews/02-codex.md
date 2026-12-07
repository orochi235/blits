## A local binding in one scope hides a free reference in another
- where: apps/playground/src/blits/ast.ts:63 (freeOf)
- scenario: A weight uses `s => gate(x => x.col > s.col ? 1 : 0, (s => s)(0.5))(s)` → the threshold helper's parameter removes the outer subject reference from the gate's free-name set. The graph offers the gate as standalone source even though the copied gate can no longer read the outer subject's column.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one bound-name set for all lexical scopes
- confidence: sure

## The signal graph treats shadowed helper names as built-ins
- where: apps/playground/src/blits/flowSignals.ts:103 (Builder.signal)
- scenario: A weight uses `s => { const level = () => () => 0.25; return level("gain")(s); }` → the graph draws a dependency on the composition's gain level, and copying the node produces the built-in level lookup instead of the local function's result.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/ast.ts
- size: function
- cause: helper recognition ignores lexical bindings
- confidence: sure

## Level reads through an alias lose input tracking
- where: apps/playground/src/blits/expr.ts:156 (levelsReadBy)
- scenario: A weight uses `(() => { const read = level; return s => read("gain")(s); })()` → the wrapper has no dependency on the gain level. Its changes cannot notify the mix through this weight and input history does not capture the weight as level-driven. Calling `level("gain")` directly inside the returned function registers the dependency.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: text matching detects only direct calls
- confidence: sure

## A fit can pass validation with missing or invalid child rates
- where: apps/playground/src/blits/expr.ts:167 (isPlan)
- scenario: A custom fit returns `(span, kids, plan) => ({ ...plan, rate: [] })` on a span with children → the result passes validation and blits divides by undefined and multiplies a child's rate by undefined, producing NaN layout times and rates in place of the original plan.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plan validation checks array shape without validating entries
- confidence: sure

## An easing literal in a weight allocates a permanent pointer circle on every read
- where: apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)
- scenario: A weight uses `s => around(3, { ease: { steps: 3 } })(s)` → each subject read creates a new easing object, misses the cache, and retains a signal and circle for the life of the mix. Each pointer move visits every accumulated circle.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded cache keyed by easing object identity
- confidence: sure

## Pointer-dependent delay stamps read subjects the preview mix never plotted
- where: apps/playground/src/blits/stamps.ts:63 (delaysOf)
- scenario: With a dot stage and stagger `s => 100 * around(3)(s)`, the Flow panel plots one array of subject objects in `previewScopeOf` and reads newly created objects in `delaysOf`. The mix looks up positions by subject identity and returns zero for every dot, including those near the pointer. A target using the same signal can incorrectly exclude every dot.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview scope and delay grid use different subject instances
- confidence: sure

## A custom pointer easing can throw outside expression fault handling
- where: apps/playground/src/blits/expr.ts:99 (compileIn)
- scenario: A weight uses `around(3, { ease: u => { if (u > 0.5) throw new Error("curve"); return u; } })` → compilation returns the bare signal. When the pointer comes close to a dot, the mix's read throws out of the signal instead of substituting zero and recording the fault. The composed form `s => around(3, { ease: ... })(s)` goes through the expected catch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: design
- cause: carried signals bypass the runtime fault wrapper
- confidence: sure

## A fitted child's score can retain the seek that the span removed
- where: apps/playground/src/blits/clip.ts:137 (clipOf)
- scenario: An unstarted child inside a span has a 400 ms pass, a 200 ms seek, and a hit at local time 100. Span fitting sets the child's elapsed time at its fitted cue to zero. The score builds the pass from its saved seek and keeps that geometry in placeFrom. The hit disappears from the score and the last 200 ms of playback can be presented as a fade instead of part of the pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fitted geometry uses the source seek instead of fitted elapsed time
- confidence: sure

## A reverse group clips a child with a negative seek at the wrong times
- where: apps/playground/src/blits/clip.ts:169 (entryOf)
- scenario: A group starts at 0, runs at -1, and seeks to 700. Its child starts at group time 100 with rate 1, seek -100, and a 400 ms pass. The child's raw elapsed time drops from 500 to 0 between score times 0 and 500, crossing 400 at time 100. The clip clamps the cue to zero and draws the pass from 200 to 600 instead of 100 to 500.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clamped cue loses the interval between the playback boundary and cue
- confidence: sure

## The flow omits share operations
- where: apps/playground/src/blits/flowSignals.ts:8 (OPS)
- scenario: A weight uses `share(level("gain"), 0, 2)` → the graph shows the gain level feeding a generic expression, without the share operation or its member parameters. The other compiled signal operators get a signal node that exposes their parameters.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete signal operator list
- confidence: sure

## Reapplying delay stamps duplicates the spread parameter
- where: apps/playground/src/blits/stamps.ts:92 (stampDelays)
- scenario: A caller applies `stampDelays` to an already stamped flow to update a stagger from 0–50 ms to 0–100 ms. The grid changes, but the spread parameters now contain both the previous range and the new one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: appends a derived parameter without replacing the previous value
- confidence: sure

## Invalid pointer easing leaves a new circle behind on every failed read
- where: apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)
- scenario: While editing a weight to `s => around(3, { ease: "ease-inout" })(s)`, each subject read pushes a circle before blits rejects the misspelled easing. The expression catches the error and playback continues, so the failed reads keep accumulating circles that pointer moves must update.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: circle retained before signal construction succeeds
- confidence: sure

## Parentheses around a helper name hide its signal from the flow
- where: apps/playground/src/blits/flowSignals.ts:20 (calleeOf)
- scenario: A weight written as `(level)("gain")` compiles and follows the gain level just like `level("gain")`. Acorn preserves the callee's parentheses, so the graph treats the call as a generic expression and omits the gain dependency.
- evidence: read
- severity: low
- fix:
- size: line
- cause: call recognition does not unwrap the callee
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 13 findings, files read: 7 -->
