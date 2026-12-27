## Retargeting with easeOutCirc sends the subject far behind its starting position
- where: src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)
- scenario: In the moving-subject retarget setup in test/values/motion/keys.test.ts, cue a 500 ms keys patch from the current position to 20 units ahead, with an incoming speed of 0.02 units/ms and easeOutCirc. At 125 ms, the bend alone subtracts about 4,185 units because the fitted curve's initial slope is 0.55079 / 0.00037. The unbent ease moves the subject about 13 units forward at that point. The reference curve leaves vertically, which the retarget path handles by skipping its finite-slope bend, so this ordinary forward retarget should stay near the intended 20-unit motion.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs
- size: function
- cause: the fit replaces a vertical tangent with a steep finite slope
- confidence: sure

## Files read
src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->
