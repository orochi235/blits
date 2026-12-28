## A negative-coverage ink motion adds chroma while subtracting the rest of the color
- where: src/values/color/color.ts:128 (inked)
- scenario: Keep an opaque red ink voice under a spring fading the same red to transparent. The underdamped spring in test/values/color/ink-motion.test.ts already produces a negative-coverage sample. When the voices overlap at that sample, the spring subtracts premultiplied lightness, hue components, and coverage, but adds chroma because widening takes an unsigned norm. The resulting ink pose has more unpremultiplied chroma than red. All four premultiplied color components should carry the same coverage sign, so the two contributions should still show red at reduced coverage.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: line
- cause: unsigned chroma when widening a signed contribution
- confidence: sure

## Ink extrapolation stores a negative chroma that reverses the hue a second time
- where: src/values/color/color.ts:142 (lerpInk)
- scenario: Use the documented overshooting key easing with an opaque red stop and an opaque neutral-gray stop, at an eased fraction of 1.2. The interpolated chroma goes negative and the stored a/b vector crosses through zero. The five-number result also stores a negative chroma, so heldChroma reverses the vector when displaying it. The same keys on ink(last()) show the hue of the extrapolated vector. The five-number format should preserve the extrapolated vector's direction and store its chroma magnitude.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: line
- cause: signed polar radius stored as chroma magnitude
- confidence: sure

## Ink tweens keep negative coverage that the channel lerp clamps away
- where: src/values/color/lch.ts:247 (solveLch)
- scenario: Use the transparent-to-opaque fade from test/values/color/ink-motion.test.ts with the undershooting easing from test/values/color/color.test.ts, which returns -1. At an interior sample the tween emits coverage -1 and subtracts from another ink voice, while the documented equivalent channel lerp writes zero and leaves that voice alone.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: eased motion reconstructs signed physics coordinates without applying lerp coverage rules
- confidence: sure

## A packed ink tween loses the held chroma of a folded pose
- where: src/values/color/lch.ts:68 (lchPair)
- scenario: Use the vec([sum(), ink()]) tween setup in test/values/color/ink-motion.test.ts and take the ink coordinates for both endpoints from a pose that folds equal red and blue ink voices. The endpoint deliberately holds more chroma than the length of its averaged a/b vector. A tween between identical copies should hold that color. The motion's hue-space conversion discards the held chroma, so the interior is less saturated and the exact-target copy at landing restores the original saturation abruptly. The packed channel lerp keeps the held chroma throughout.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: hue-space motion derives packed chroma from the hue vector
- confidence: sure

## An ink tween can alter its near-neutral start while an easing holds at zero
- where: src/values/color/lch.ts:239 (solveLch)
- scenario: Tween from [0.5, 0.00009, 0, 1] to [0.5, 0, 0.15, 1], the near-neutral endpoints from test/values/color/ink-motion.test.ts, with an end-jumping steps easing. During the first held step the easing gives zero. The tween reconstructs the starting chroma at the destination hue, yielding roughly [0.5, 0, 0.00009, 1], while the channel lerp returns the authored start exactly.
- evidence: read
- severity: low
- fix: src/values/color/lch.ts, src/values/motion/easing/tweened.ts
- size: function
- cause: endpoint preservation only tests elapsed time
- confidence: sure

## An invisible color key sample still tints another voice
- where: src/values/color/color.ts:91 (lerpLabInto)
- scenario: Extend the undershooting color keys test in test/values/color/color.test.ts to fade from half-coverage red to full-coverage blue, using the same easing that returns -1. The sample has exactly zero coverage but still carries the difference between full red and full blue in its OKLab axes. Lay it over a second voice on color() and it changes that voice's visible color without adding any coverage. The zero-coverage key sample should contribute zero to every axis.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts, src/gpu/wgsl/channels.ts
- size: line
- cause: coverage guard excludes zero
- confidence: sure

## Signed coverage in a replacing color can masquerade as a blend-mode tag
- where: src/values/color/color.ts:358 (toHex)
- scenario: On ink(last()), use a zero-stiffness, zero-damping spring with the white OKLab value as its start and velocity [-2, 0, 0, -2] per second. Its four-number pose after one second is [-1, 0, 0, -1]. This signed motion sample has no visible coverage, but blendHex identifies -1 as a multiply tag and doubles the backdrop's linear red axis. With under set to 0x808080, toHex changes the backdrop. CSS and layHex use the same ambiguous blend decoding.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts, src/values/color/blend-modes.ts
- size: design
- cause: blend tags share the signed coverage field
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts

<!-- done: 7 findings, files read: 2 -->
