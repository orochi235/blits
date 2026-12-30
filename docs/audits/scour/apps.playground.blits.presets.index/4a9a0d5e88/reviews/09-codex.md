## The backward preset clips the forward row at the peak of its sweep
- where: apps/playground/src/blits/presets/backward.ts:20 (sweep)
- scenario: Widen the stage canvas to 900 × 320 CSS pixels and scrub to about 1490 ms. The first dot in the forward row is almost 18 px above its nominal center at y = 40. The stage sizes its radius at about 25.5 px for this 10 × 3 grid, so the canvas cuts off the top of the dot near the sweep's peak. The forward sweep should stay fully visible for comparison with the other two rows.
- evidence: read
- severity: low
- fix:
- size: line
- cause: upward travel exceeds the top row's available clearance
- confidence: sure

## Files read
apps/playground/src/blits/presets/anchors.ts
apps/playground/src/blits/presets/backward.ts
apps/playground/src/blits/presets/blend.ts
apps/playground/src/blits/presets/bounded-glow.ts
apps/playground/src/blits/presets/crossfade.ts
apps/playground/src/blits/presets/fold-rules.ts
apps/playground/src/blits/presets/freeze-handover.ts
apps/playground/src/blits/presets/index.ts
apps/playground/src/blits/presets/logo.ts
apps/playground/src/blits/presets/marks-hits.ts
<!-- done: 1 findings, files read: 10 -->
