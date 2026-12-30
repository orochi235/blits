## A plateau beyond the pass keeps a finished tween from landing
- where: src/values/motion/easing/easing.ts:436 (linearCurve)
- scenario: Give a tween `{ linear: [0, [1, 1.2, 1.4]] }`. This is a CSS linear easing whose stops extend past 100%. The tween reaches and keeps its goal at phase 1 because `left` forces the terminal value there, but `lastStepOf` returns 1.2 and the motion's landing queries report another 20% of the duration. Conversely, `{ linear: [0, [1, 0.5, 1], [0, 2]] }` holds the goal from phase 0.5 through the end, but the stop at 2 hides that plateau from the landing queries.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: finds the final plateau over the stop list instead of the tween's pass
- confidence: sure

## A slowly releasing function remap reports motion while still on its hold
- where: src/values/motion/easing/easing.ts:291 (sideSlope)
- scenario: Use the hold-and-release function pattern from the owner remap tests with `u => 0.02 * Math.max(0, u - 0.5) + 3.96 * Math.max(0, u - 0.75)` on a 1000 ms owner mapping 0 to 1000. At 499.99 ms the children still read 0 and remain there up to 500 ms. Both probes in the first span cross the release. Their secants are about 0.016 and 0.02, so the absolute agreement tolerance accepts a slope of 0.014. The owner reports motion through `childSpeed` and `childStands` during the hold.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: absolute secant tolerance hides a nearby low-speed corner
- confidence: sure

## A clamped owner remap reports child motion along a flat clock
- where: src/values/motion/easing/remap.ts:149 (childSpeed)
- scenario: Use the existing day-long owner-remap test's curve `u => u + (1 - u) * -5e-10` over `[0, 86400000]`. At owner time 0.02 ms the raw child clock is still below the window. `childTime` holds it at 0 until about 0.0432 ms, while `childSpeed` gives about 1 and `childStands` says it is moving. Velocity and heading queries therefore disagree with the clock the children actually read.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: differentiates the raw curve after the child clock has been clamped
- confidence: sure

## A packed reversal can be reported before the source actually jumps
- where: src/values/motion/easing/stretches.ts:66 (place)
- scenario: A timeline uses a 96 ms pass over `[0, 1000]` with `{ linear: [0, [1, 0.7], [0, 0.7], 1] }`. The reversal stretch is reported at `0.7 * 96` (67.19999999999999 ms), but dividing that time by 96 yields a phase below 0.7. At the reported jump time `sourceAt` is still near 1000 and has yet to jump to 0. The documented timeline caller can dispatch marks crossed by the jump while its playhead still reads the departing side.
- evidence: read
- severity: low
- fix: src/values/motion/easing/stretches.ts
- size: function
- cause: phase-to-time conversion rounds to the departing side of the jump
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 4 findings, files read: 4 -->
