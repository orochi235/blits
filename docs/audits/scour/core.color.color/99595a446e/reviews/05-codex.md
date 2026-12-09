## The oklab return documentation omits the coverage component
- where: src/values/color/color.ts:272 (oklab)
- scenario: Prepare a packed patch or reconstruct a color for css by following the documented three-component layout. The actual value occupies four components, and a reconstructed [L, a, b] has zero coverage in css and toHex. The documented layout should include the trailing 1 so callers preserve full coverage.
- evidence: read
- severity: low
- fix: src/values/color/color.ts
- size: line
- cause: incomplete return tuple documentation
- confidence: sure

## A hue motion on a vector's ink member goes through gray
- where: src/values/color/color.ts:144 (roundsHue)
- scenario: Put ink() beside a scalar in vec([sum(), ink()]) and cue a linear tween with packed endpoints carrying five-number ink poses of equal chroma and opposite hues. ink() has a five-axis stored value, but roundsHue selects the four-axis hue space used for standalone compact color stops. The vector discards that space and interpolates the two hue vectors to zero at the midpoint, although a motion on a vector member is supposed to use that member's interpolation space.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/color/lch.ts, src/engine/fold/vec/memberspace.ts
- size: design
- cause: compact motion space attached to a wider stored member
- confidence: sure

## A replacing color can mistake negative motion coverage for a blend tag
- where: src/values/color/color.ts:324 (toHex)
- scenario: Cue an ink(last()) glide from opaque white with premultiplied velocity [-8, 0, 0, -8] and a 250 ms time constant. When the glide settles, its coverage is exactly -1 and its premultiplied lightness is negative. toHex dispatches the raw four components as a multiply pose and brightens a gray backdrop instead of returning it unchanged for nonpositive coverage. css likewise emits an opaque multiply color instead of a transparent one.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts, src/values/color/lch.ts
- size: design
- cause: blend tags share the coverage slot with unclamped motion output
- confidence: sure

## An angled vector rule is silently replaced by ordinary color averaging
- where: src/values/color/color.ts:149 (averages)
- scenario: Use color(vec(4, angle())) or ink(vec(4, angle())). The stock vector has op 'sum' and records its turns in stock.turns, so it passes the scalar stock.turn check and builds exactly the default average, discarding every turn. A color constructor should refuse this rule, as it does with a scalar angle() and as its supported rule list specifies.
- evidence: read
- severity: low
- fix: src/values/color/color.ts
- size: line
- cause: scalar sum recognition ignores vector metadata
- confidence: sure

## Retargeting a hue spring below zero coverage resets its running color and velocity
- where: src/values/color/lch.ts:52 (lchPair)
- scenario: Spring an opaque red ink color toward transparent with low damping, so the first overshoot takes coverage below zero. While it is there, retarget the spring to opaque blue. The new stretch borrows the blue coordinates for its negative-coverage launch and startRates discards all launch rates except coverage. A read at the change can therefore jump in the premultiplied components and their velocities, and the color that comes back into view follows a reset path. The documented retarget starts from the running value and velocity.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: negative coverage treated as missing color during motion conversion
- confidence: sure

## Setting a moving hue spring to transparent drops its carried chromatic velocity
- where: src/values/color/lch.ts:107 (startRates)
- scenario: Spring an opaque red ink color toward opaque blue and call set(subject, [0, 0, 0, 0]) while it is still turning. The inherited coverage velocity is zero because both original stops are opaque, but the chromatic velocity is nonzero. startRates zeroes every rate at the transparent launch, so an immediate motion read reports zero chromatic velocity and the spring restarts from rest. Moving.set promises to keep the spring's velocity.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: design
- cause: polar coordinates cannot represent this transparent launch derivative
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 6 findings, files read: 3 -->
