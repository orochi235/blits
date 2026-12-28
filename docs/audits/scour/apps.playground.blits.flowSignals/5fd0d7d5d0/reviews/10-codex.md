## Motion patch callbacks are missing from the signal flow and channel fold
- where: apps/playground/src/blits/flow.ts:96 (flowOf)
- scenario: Edit the spring-retarget preset's existing expression-valued offset target to `s => [0, 60 * level("height")(s)]` and add the height level. The spring target reads that level, but the diagram leaves its node unconnected and the offset fold omits it. Motion option expressions need dependency edges just as function patch callbacks do.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback dependency collection covers only function patches
- confidence: sure

## A reusable enclosing signal can freeze a live pointer radius
- where: apps/playground/src/blits/flowSignals.ts:235 (Builder.signal)
- scenario: Set a voice's weight to `(s, set) => peak(around(2 + level("size")()))(s, set)`, then wire the peak node to another voice's weight on the Both tab. The inner around node correctly has no output port, but peak still exposes the same dynamic construction in its copied source. The copy constructs the circle once when compiled, so moving the size slider updates the original voice's radius and leaves the wired voice at the old radius.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the live-radius reuse check only looks at the outer helper
- confidence: sure

## The color fold can display a rest with the wrong number of layers
- where: apps/playground/src/blits/flow.ts:172 (foldOf)
- scenario: In a composition with five color voices, select the overlay rule and open the color fold. The flow's channel describes the five-layer mix, but the rest node shows the four-layer rest from the separately constructed kit. The fold should display the same rest the mix uses.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FlowPanel.tsx, apps/playground/src/blits/outline.ts
- size: design
- cause: fold rest is read from a separate kit with independent capacity
- confidence: sure

## A nested span displays two different priorities under the same label
- where: apps/playground/src/blits/params.ts:158 (groupParams)
- scenario: Give a nested span a strong priority for fitting its children and a weak priority in its parent. Its flow node and Both box display two rows labeled priority, so the rows do not identify which fit each value controls. The compiler passes the values separately as priority and parentPriority.
- evidence: read
- severity: low
- fix:
- size: line
- cause: span settings and parent hints use the same display label
- confidence: sure

## Files read
apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 4 findings, files read: 4 -->
