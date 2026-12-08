## Span-fit's grow voice collapses every dot at the start of its pulse
- where: apps/playground/src/blits/presets/span-fit.ts:15 (swing)
- scenario: Play the preset from 0 ms. The grow voice supplies scale 0 at its first key and returns toward 0 at its last key, shrinking dots to nothing at the beginning and nearly nothing before the voice ends. The playground multiplies scale, so the resting key for a grow pulse should leave the dots at their normal size (scale 1).
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/presets/span-fit.ts
- size: line
- cause: additive zero used as the multiplicative scale identity
- confidence: sure

## Owner fade switches the warm tint on and off at full strength
- where: apps/playground/src/blits/presets/owner-fade.ts:52 (warm voice)
- scenario: Play through the band's 400 ms fade-in or lower the amount slider during playback. Bob and swell respond continuously to the owner weight. Warm uses the default replace color rule, which gates the full orange tint at a weight threshold, so the tint snaps between the stage color and orange instead of fading with the other voices.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/presets/owner-fade.ts
- size: line
- cause: replace color rule gates weight instead of scaling coverage
- confidence: sure

## Pointer glow's tint jumps while its halo slews
- where: apps/playground/src/blits/presets/pointer-glow.ts:22 (glow voice)
- scenario: During playback, move the mouse level slider from 0 to 1 and back. The halo strength follows the 150 ms rise and 900 ms fall, but the full yellow tint switches abruptly at the default replace rule's weight threshold. Both channels are in the same weighted patch and should follow the slew together.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/presets/pointer-glow.ts
- size: line
- cause: replace color rule gates weight instead of scaling coverage
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 3 findings, files read: 5 -->
