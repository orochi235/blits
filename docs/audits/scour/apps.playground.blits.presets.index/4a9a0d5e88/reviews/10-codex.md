## Logo rainbow lags hover changes despite the rail's immediate switch
- where: apps/playground/src/blits/presets/logo.ts:87 (logo composition)
- scenario: Play the logo at hover 0, move the hover slider to 1, and then return it to 0 once the rainbow is visible. The rainbow's weight slews through the replacement band's threshold on each change, so the ordinary hues persist briefly on entry and the rainbow persists briefly on exit. The rail toggles the rainbow layer immediately and slews only the halo. The abrupt color cut itself is the expected behavior.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: rainbow replacement uses the halo's slew timing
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
