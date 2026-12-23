## Remap velocity leaks across a piecewise easing corner
- where: src/values/motion/easing/remap.ts:73 (remapSlope)
- scenario: Remap a 1000 ms function patch with `{ linear: [0, [0, 0.5], 1] }` and read at voice time 499.9995 ms → the source is still on the flat half, but the difference quotient samples the rising half and reports motion. The velocity within the plateau should be zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite difference crosses a known breakpoint
- confidence: sure

## Owners report clock motion while a piecewise remap holds their children still
- where: src/values/motion/easing/remap.ts:131 (childSpeed)
- scenario: Give an owner a 1000 ms remap with `{ linear: [0, [0, 0.5], 1] }` and query its child clock speed at 499.95 ms → the symmetric sample straddles 500 ms and returns a positive speed, even though the child clock is stationary at that time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite difference crosses a known breakpoint
- confidence: sure

## Tween reads report motion before a piecewise easing leaves its plateau
- where: src/values/motion/easing/tweened.ts:51 (eased)
- scenario: Read a 1000 ms tween from 0 to 100 with `{ linear: [0, [0, 0.5], 1] }` at 499.95 ms → the read returns position 0 and positive velocity because its slope sample includes the rising segment after 500 ms. At the requested time the velocity is zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite difference crosses a known breakpoint
- confidence: sure

## Same-moment replacements lose a function patch's starting velocity
- where: src/values/motion/easing/velocity.ts:65 (readOf)
- scenario: Cue a tagged stateless `patch(400, …)` with a linear value and `velocity: () => ({ x: 250 })`, then cue a spring with `replaces` for that tag at the same time before the first probe → `readOf` handles the unframed handoff only for motion patches. The function path reaches `fnRead`, which gets NaN from `frameOf` and lends nothing. The replacement should inherit 250, as it does after a probe at time zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unframed handoff only implemented for motion patches
- confidence: sure

## Wave metadata edits are silently ignored once its plan has been read
- where: src/values/motion/easing/wave.ts:64 (planOf)
- scenario: Copy a square wave with a fresh `wave` options object and depth `{ x: 2 }`. Read the copy once, change `copy.wave.depth.x` to 5, then read or cue it at the positive part of the cycle → it still gives 2. The writable metadata now says 5 and the copy's documented options should agree with what plays. If options are intended as snapshots, the exposed metadata should be read-only.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: plans keyed by writable option objects
- confidence: sure

## Wave depth types allow symbol channels the engine cannot play
- where: src/values/motion/easing/wave.ts:26 (WaveOptions)
- scenario: Construct `wave<unknown, { [x]: number }>(1000, { depth: { [x]: 2 } })` with a unique symbol `x` → this typechecks, but `Object.entries` drops the only depth and the wave returns an empty delta. Kits explicitly exclude symbol channels, so the depth type should also exclude them.
- evidence: read
- severity: low
- fix:
- size: design
- cause: depth key type includes symbols
- confidence: sure

## A custom easing's steep finite start is treated as a jump
- where: src/values/motion/easing/easing.ts:155 (startSlope)
- scenario: Retarget keys using a custom easing `u => u <= 0.00025 ? 2000 * u : 0.5 + 0.5 * (u - 0.00025) / 0.99975`. The first probe is 0.002, so the helper returns Infinity and the retarget skips its velocity-matching bend. The equivalent `{ linear: [0, [0.5, 0.00025], 1] }` produces the finite slope of 2000 and gets the bend.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sample magnitude used as a jump test
- confidence: sure

## A velocity callback can overwrite the value returned by the same read
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: Define a vector function patch whose `at` and `velocity` share a scratch vector via `setting.keep`. Have `at` fill it with coordinates [2, 3] and `velocity` refill it with rates [4, 5]. A handle read returns [4, 5] for both fields since the coordinates are copied only after the velocity callback. It should return the value as it was when `at` returned.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: value copied after invoking the next callback
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 8 findings, files read: 6 -->
