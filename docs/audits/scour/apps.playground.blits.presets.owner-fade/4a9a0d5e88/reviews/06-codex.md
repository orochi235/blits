## Stagger wave snaps to rest on every default playback lap

- where: apps/playground/src/blits/presets/stagger-wave.ts:7 (composition)
- scenario: Play the default preset with looping enabled. Just before the 4,000 ms wrap, the first dot is about 400 ms into its 1,200 ms pass, lifted and enlarged. When playback seeks back to the start, it jumps to its neutral offset and scale. The repeating wave should return continuously to its starting pose at the lap boundary.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: score wraps while staggered pulses are still in flight
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 1 findings, files read: 5 -->
