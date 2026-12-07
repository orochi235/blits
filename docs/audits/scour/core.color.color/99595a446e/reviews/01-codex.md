## An ink tween can take its colors from a different motion sampled by its easing
- where: src/values/color/lch.ts:134 (closedLch)
- scenario: An ink tween's custom easing reads the live value of a separate ink spring to drive its progress. That spring's evaluation overwrites PAIR while the tween is inside closed(). The tween then interpolates the spring's endpoints instead of its own until it reaches its final stop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared endpoint scratch survives across a user callback
- confidence: sure

## A hue-space glide can lose the chroma velocity it was released with
- where: src/values/color/lch.ts:104 (closedLch)
- scenario: Glide an opaque neutral [0.5, 0, 0, 1] for a time constant of 250 ms with velocity [0, 0.2, 0, -4]. The raw extrapolated goal has zero coverage, so lchPair borrows the neutral start for that goal and uses atan2(0, 0) as the start hue. With the same release rotated onto the b axis, [0, 0, 0.2, -4], dC becomes zero and the glide stays gray while it fades. The rotated glide should retain its release velocity and develop color on the b axis.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a neutral coast derives its chroma direction from its raw goal
- confidence: sure

## A spring retarget near neutral can discard its incoming chroma velocity
- where: src/values/color/lch.ts:119 (closedLch)
- scenario: Retarget an ink spring as it moves toward neutral, at [0.5, 0.00005, 0, 1] with velocity [0, -0.1, 0, 0], to a vivid color on the positive b axis. The start hue is replaced by the target hue, which projects almost none of the incoming a velocity onto dC, and the GRAY guard zeros dh. The new stretch starts with effectively zero a velocity instead of continuing the incoming motion.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the gray interpolation shortcut changes the spring's initial coordinate basis
- confidence: sure

## The color renderer can mistake negative coverage for a blend mode
- where: src/values/color/color.ts:314 (toHex, css)
- scenario: A four-number color pose at coverage -1, such as [0, 0, 0, -1] from a color(last()) coverage tween whose easing returns -1 between transparent black and opaque black, renders as an opaque white multiply layer in css(). It should be transparent just as it is at a neighboring negative coverage. With a red endpoint the same tag collision also changes toHex() on a midtone backdrop, since the negative lightness in the first slot is read as a multiply factor greater than one.
- evidence: read
- severity: low
- fix: src/values/color/blend-modes.ts
- size: design
- cause: blend tags share the coverage slot and are decoded before checking coverage
- confidence: sure

## The pin light description gives the wrong threshold for light layers
- where: src/values/color/stack-rules.ts:113 (pinLight)
- scenario: For an opaque layer channel of 0.75 over a base channel of 0.3 in linear sRGB, the published twice-the-layer rule predicts lightening against 1.5, which would clip to white. The code lightens against 2 × 0.75 − 1 = 0.5.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the light branch's minus-one term is missing from the description
- confidence: sure

## The color dodge description promises white over a black base
- where: src/values/color/stack-rules.ts:41 (colorDodge)
- scenario: Render an opaque white colorDodge() layer over black. The base-zero branch in dodge returns black, although the description says white blows out to white. The same exception applies to any zero channel of a saturated base.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documentation omits the zero-base exception
- confidence: sure

## The color burn description promises black over a white base
- where: src/values/color/stack-rules.ts:50 (colorBurn)
- scenario: Render an opaque black colorBurn() layer over white. The base-one branch in burn returns white, although the description says black burns to black. The same exception applies to any full channel of a saturated base.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documentation omits the full-base exception
- confidence: sure

## A spring released at zero coverage replaces the authored premultiplied color velocity
- where: src/values/color/lch.ts:113 (closedLch)
- scenario: Start an ink spring at transparent [0, 0, 0, 0] toward opaque white with velocity [0, 0, 0, 1]. The stretch borrows white's L at the start, skips the rate conversion and reconstructs vo[0] as L × dw, approximately 1. The authored premultiplied lightness velocity was 0. Coverage and premultiplied lightness start rising together even though only coverage was given an initial velocity.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the zero-coverage branch discards the three incoming color rates
- confidence: sure

## The css documentation promises an alpha that blend-mode poses do not emit
- where: src/values/color/color.ts:331 (css)
- scenario: Fold a red voice at half weight with color(multiply()) and call css() on the pose. The public comment describes the result as the color with its coverage as alpha, but blendCss emits an opaque color whose channels already encode the partial strength. A caller applying the documented half-alpha interpretation to the result would apply the coverage twice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the public description only covers ordinary color and ink poses
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 9 findings, files read: 3 -->
