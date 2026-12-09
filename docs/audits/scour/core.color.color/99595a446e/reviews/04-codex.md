## The oklab helper documents three components but returns four
- where: src/values/color/color.ts:272 (oklab)
- scenario: An author follows the helper's documented [L, a, b] shape and appends a coverage component: css([...oklab(0xff0000), 1]) should be opaque red. The five-element result is decoded as an ink pose, with the helper's actual fourth component, 1, interpreted as chroma. It emits a different CSS color. The helper should document all four returned components so authors can construct a coverage-bearing value correctly.
- evidence: read
- severity: low
- size: line
- cause: missing coverage coordinate in the documented return shape
- confidence: sure

## Color factories silently accept vector sum rules and discard their axes
- where: src/values/color/color.ts:153 (averages)
- scenario: Pass vec([angle(), sum()]) to color() or ink(). The vector is registered as a sum with per-axis turns, so it has stock.turn undefined and passes the check. The factory silently replaces it with its own plain color average, discarding the angular rule and the supplied vector width. These factories document scalar sum() as the averaging rule and should reject the vector rule.
- evidence: read
- severity: low
- size: line
- cause: scalar sum detected without testing its axis count
- confidence: sure

## A hue-space drift can report rest before it starts moving
- where: src/values/color/lch.ts:174 (closedLch)
- scenario: Cue a spring on ink() from [0.5, 0, 0, 1] with velocity [0.0105, 0, 0, 0.006], stiffness and damping both 0, settle 0.01, and settleBy 'length'. The raw velocity length is about 0.0121, so release keeps it. In OKLCH its rates are [0.0075, 0, 0, 0.006], length about 0.0096, so the release sample reports rest and snaps to the start. Two seconds later the displacement exceeds the threshold and the same drift starts reporting motion. A drift must make a single settle decision for the whole stretch.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: drift release and sampling apply settle in different coordinate spaces
- confidence: sure

## An ink spring retarget loses its position and velocity during coverage overshoot
- where: src/values/color/lch.ts:109 (startRates)
- scenario: Run an underdamped ink spring from opaque red to [0, 0, 0, 0], then retarget to opaque blue just after the spring overshoots below zero coverage. At the new stretch's launch, the premultiplied position returned by read() jumps from red times the current coverage to blue times that same coverage. The derivative also changes because the launch keeps only the coverage rate. A retarget should preserve the previous stretch's premultiplied position and velocity through the release.
- evidence: read
- severity: medium
- size: function
- cause: nonpositive coverage discards the existing color and skips velocity conversion
- confidence: sure

## A stepped ink tween changes the starting color while its easing holds at zero
- where: src/values/color/lch.ts:174 (closedLch)
- scenario: Tween on ink(last()) from a near-neutral [0.5, 0.00005, 0, 1] to [0.5, 0, 0.15, 1], using a two-step end-jump ease. For the first half, eased progress is zero, so the tween should match the channel's lerp(from, to, 0) and keep the authored color. Instead, lchPair borrows the target hue for the near-neutral start and the conversion back places the small starting chroma on the b axis during the hold.
- evidence: read
- severity: low
- size: function
- cause: exact eased endpoints reconstructed from hue-adjusted coordinates
- confidence: sure

## Files read
src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 5 findings, files read: 3 -->
