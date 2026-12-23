## Tween reads report a large velocity on the flat part of a CSS linear jump
- where: src/values/motion/easing/tweened.ts:52 (eased)
- scenario: Tween from 0 to 100 over 1000 ms with `{ linear: [0, [0, 0.5], [1, 0.5], 1] }`. Reading at 499.95 ms returns value 0 but about 500,000 units/s because the slope window samples both sides of the jump. The value is stationary there, just as for the equivalent `steps(2, end)` plateau.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: centered finite difference crosses a piecewise discontinuity
- confidence: sure

## A CSS linear jump gives a remap a fictitious speed on either side
- where: src/values/motion/easing/remap.ts:74 (remapSlope), src/values/motion/easing/remap.ts:131 (childSpeed)
- scenario: Use `{ linear: [0, [0, 0.5], [1, 0.5], 1] }` on a 1000 ms remap with window [0, 1000]. Just before 500 ms, the source clock is stationary. A function patch's velocity, or the mix-time velocity of a child under this remap, is multiplied by a large positive speed because the derivative samples straddle the jump. Both should report zero on the plateau.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: only packed steps bypass finite differences at jumps
- confidence: sure

## A continuous custom easing can lose its retarget velocity correction
- where: src/values/motion/easing/easing.ts:155 (startSlope)
- scenario: Retarget a moving keys voice with `from: 'current'` and the continuous easing `u => u / (0.0005 + 0.9995 * u)` for a fast initial response. Its finite starting slope is 2000, but its sample at 0.000001 exceeds 0.001, so startSlope reports infinity. The first segment then skips the correction that should match the subject's incoming speed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sample magnitude used as a discontinuity test
- confidence: sure

## A function patch read can return the velocity buffer as its value
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: A two-axis function patch uses one scratch vector from setting.keep for both at and velocity, filling it with position in at and with the derivative in velocity. Sampling only at gives the intended position. A handle read retains the vector reference from at, calls velocity, then copies the overwritten vector into value. Snapshotting the position before the second callback would preserve both results.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: position copied after calling the second callback
- confidence: sure

## Same-frame replacement reads a fresh eased motion's stored velocity instead of its curve's velocity
- where: src/values/motion/easing/velocity.ts:65 (readOf)
- scenario: After syncing, cue a tagged linear tween from 0 to 100 over 1000 ms, then cue a spring that replaces it on the same subject before probing. The unframed handoff returns the first tween stretch's stored zero velocity. Probing the tween once at the same clock time before cueing the spring instead lends 100 units/s. Both handoffs take place at the start of the same linear stretch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fresh runs bypass evaluation of the first stretch
- confidence: sure

## A wave declares a __proto__ channel but drops it from its sampled delta
- where: src/values/motion/easing/wave.ts:119 (wave)
- scenario: Build `wave<null, { __proto__: number }>(1000, { depth: { ['__proto__']: 5 } })` and sample the patch directly at quarter phase, as a host can with a keys patch. The wave declares the channel in writes, but assigning 5 to the inherited __proto__ setter creates no own property. The delta should contain an own numeric channel, as the analogous keys delta does. Mixes refuse this channel name, so the issue is confined to direct patch clients.
- evidence: read
- severity: low
- fix:
- size: line
- cause: assignment through an inherited setter
- confidence: sure

## A stepped owner reports average clock speed exactly when its initial plateau starts
- where: src/values/motion/easing/remap.ts:131 (childSpeed)
- scenario: Cue a moving tagged child at time 0 under a forward owner with a 1000 ms remap over [0, 1000] and `{ steps: 2 }`. After probing at the owner's start, a mix-time velocity read takes the owner's speed as 1 at time 0 and 0 at time 1. The child clock is at source time 0 from the owner's start through the first 500 ms, so the forward velocity at the start should already be zero.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: boundary speed always uses the exterior extension
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 7 findings, files read: 6 -->
