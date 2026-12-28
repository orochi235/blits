## Packed ink motions lose the chroma that a folded ink pose holds
- where: src/values/color/lch.ts:210 (solveLch)
- scenario: Use the packed motion setup from test/values/color/ink-motion.test.ts with vec([sum(), ink()]). Author its ink member from two opaque swatches blended by ink(), for example equal red and blue contributions. After dividing out coverage, the stored chroma is the weighted mean of the swatches' chromas and exceeds the length of their averaged hue vector. Tween the scalar from 0 to 2 while giving both ends that same ink member. Each moving sample substitutes the shorter vector length for the stored chroma, desaturating a color that should hold steady, and the original chroma returns on landing. A spring or glide released from the same member loses the held chroma immediately.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the motion solver interprets packed ink as a four-axis color and reconstructs its independent chroma slot from the hue vector
- confidence: sure

## An ink overshoot stores negative chroma in a folded contribution
- where: src/values/color/color.ts:157 (lerpInk)
- scenario: Put opaque red and opaque gray in consecutive ink() keys with an easing callback that returns 1.1 midway. Coverage stays 1 and interpolated C crosses below zero. The resulting ink contribution subtracts from the other active voices' chroma totals even though it has a nonzero Lab chroma. For the same extrapolation, ink(last()) supplies four Lab numbers and widening them into ink() adds their positive chroma. A packed ink spring overshooting gray also writes negative chroma at lch.ts:270.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: signed radial travel is written into the slot for chroma magnitude
- confidence: sure

## A color key at extrapolated zero coverage still changes other voices' color
- where: src/values/color/color.ts:96 (lerpLabInto)
- scenario: On color(), key half-covered red to opaque blue and use the constant -1 easing callback pattern in test/values/color/color.test.ts. Midway through the key segment, interpolated coverage is exactly zero and the first three numbers are opaque red minus opaque blue. With a separate opaque blue voice, those numbers add into the fold and turn the blue voice red. A zero-coverage contribution should leave it blue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the coverage guard only clears strictly negative samples
- confidence: sure

## An ink tween undershoot cancels the coverage of other voices
- where: src/values/color/lch.ts:264 (solveLch)
- scenario: In an ink() mix, hold opaque white with one voice and tween another voice from transparent black to opaque white with an ease returning -1 at the midpoint, as in the coverage-undershoot keys test pattern. The tween contributes coverage -1 and the sum goes to zero, making the held white disappear. Equivalent ink() keys clamp the undershoot to a transparent contribution and keep the held white visible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: eased hue motion writes signed coverage straight into its contribution
- confidence: sure

## A folded ink color changes representation when replaced on lanes
- where: src/values/color/color.ts:248 (color)
- scenario: Probe an ink() mix showing opaque gray, then use its five-number tint [L, 0, 0, 0, 1] in a single-key voice on color(last()). Both fields are number[]. The general path takes a copy of the authored array and toHex shows gray. Once on lanes, the stock replacement copies only four axes, which toHex interprets as a transparent color. Replacement should give the same result on each path, or the channel should reject that contribution consistently.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/lanes/pull/gather.ts
- size: design
- cause: color(last()) advertises a fixed replacement width without enforcing it on contributions
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts

<!-- done: 5 findings, files read: 2 -->
