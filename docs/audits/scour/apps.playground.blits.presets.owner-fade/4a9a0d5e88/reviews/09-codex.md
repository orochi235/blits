## Pointer glow's documented weight cannot reproduce its pointer response
- where: apps/playground/src/blits/presets/pointer-glow.ts:20 (composition weight)
- scenario: Follow the preset table in apps/playground/README.md and use `slew(level('mouse'))` with the slider at its default of 0. Moving over a dot produces no glow with that expression. The shipped preset glows near the pointer because its slew follows the maximum of the pointer circle and the slider.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: preset documentation omits the spatial signal
- confidence: sure

## Stagger wave snaps the dots back to rest on each playback lap
- where: apps/playground/src/blits/presets/stagger-wave.ts:7 (composition length)
- scenario: Play the default preset with the playground's default Loop setting. The first dot reaches about phase 1/3 of its 1200 ms pass just before the 4000 ms lap, with a visible lift and enlargement. The lap seeks back near 0, where its displacement and enlargement are near zero. The preset needs a return to rest before the score wraps to keep the wave continuous across laps.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/presets/stagger-wave.ts
- size: line
- cause: score wraps mid-motion with only an entrance fade
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts
<!-- done: 2 findings, files read: 5 -->
