## A 22-step easing takes its fifteenth jump late
- where: src/values/motion/easing/easing.ts:175 (stepsCurve)
- scenario: Read `curve({ steps: 22 })(15 / 22)` at the fifteenth step boundary. Multiplying that progress by 22 gives 14.999999999999998, so jump-end still returns 14/22 instead of 15/22 at the representable boundary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: floor of rounded product without checking the boundary
- confidence: sure

## An owner rejects linear curves that only reverse outside its pass
- where: src/values/motion/easing/monotone.ts:9 (forwardCurve)
- scenario: Use an owner remap with `curve: { linear: [[1, -0.5], [0, 0], [1, 1]] }`. Its children see exactly straight progress through the entire pass and continue at average speed outside it, but the monotonicity check rejects the descending pair before phase 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: monotonicity checked outside the clock's progress interval
- confidence: sure

## Owner clock speed reports movement on a flat segment near a corner
- where: src/values/motion/easing/remap.ts:138 (childSpeed)
- scenario: Use a 1000 ms owner remap of `[0, 1000]` with `curve: { linear: [[0, 0, 0.5], [1, 1]] }`. At owner time 499.95 ms its child clock is parked at 0, but the centered sample reaches past the corner at 500 ms and returns a speed of about 0.5. A tagged child can therefore lend velocity while its clock stands still.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: centered difference crosses a piecewise-linear breakpoint
- confidence: sure

## Tween velocity spikes before a jump in a linear easing
- where: src/values/motion/easing/tweened.ts:54 (eased)
- scenario: Read a tween from 0 to 100 over 1 second with `{ linear: [[0, 0, 0.5], [1, 0.5, 1]] }` at 499.95 ms. Its value is still on the flat zero segment, but the centered sample straddles the jump and reports 500,000 units/sec instead of zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numerical slope crosses a discontinuity in a known curve
- confidence: sure

## Function patch velocity spikes before a jump in its remap
- where: src/values/motion/easing/remap.ts:81 (remapSlope)
- scenario: Remap a 1000 ms function patch that writes its source time and reports 1000 units/sec through `{ linear: [[0, 0, 0.5], [1, 0.5, 1]] }`. Read it at 499.9995 ms of a 1000 ms remap. The source clock still reads zero on its plateau, but the finite difference sees the upcoming jump and the function patch's read reports about 500 million units/sec.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numerical slope crosses a discontinuity in a known curve
- confidence: sure

## A remapped subject lends velocity after its own final pass
- where: src/values/motion/easing/velocity.ts:130 (fnRead)
- scenario: Cue a 1000 ms function patch that outputs `setting.elapsed` and declares 1000 units/sec, with a straight remap and two named subjects staggered by 0 and 500 ms. Sample both, then read the first at 1100 ms while the second is still playing. The first subject's remapped phase and source time stay at their final values, but its read still returns 1000 units/sec because the voice has no explicit `freeze: 'after'`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: remap velocity ignores phase saturation for a finished subject in a live staggered voice
- confidence: sure

## Explicit function reads before the first probe report a zero weight for a named subject
- where: src/values/motion/easing/velocity.ts:146 (fnRead)
- scenario: Cue a stateless patch with `subjects: [a]` and the default weight, whose `at` returns `{ x: setting.weight }` and whose velocity on x is zero. Sync at the start, and call `handle.read(a, 0)` before probing a. This supported explicit read returns x = 0. Probing a and reading that same time returns x = 1, even though no clock or weight changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unsampled nonsharing weights default to zero in the read setting
- confidence: likely

## A wave's accepted symbol depth silently produces no output
- where: src/values/motion/easing/wave.ts:26 (WaveOptions.depth)
- scenario: Construct `wave<unknown, { [level]: number }>(1000, { depth: { [level]: 2 } })` with a unique symbol `level`. The call typechecks, but the patch declares no writes and returns no delta for that depth because the plan enumerates string keys only. Kits already exclude symbol channels, so the wave options should reject that depth at compile time.
- evidence: read
- severity: low
- fix:
- size: design
- cause: wave depth's mapped type includes unsupported symbol keys
- confidence: sure

## A wave's exposed options can disagree with the CPU plan and with a copy
- where: src/values/motion/easing/wave.ts:114 (wave at)
- scenario: Build a square wave with depth x = 2. Set `p.wave!.depth.x = 5`, an ordinary assignment accepted by the declared options type. The original patch still outputs 2 at phase 0.25, while a copy with `wave: { ...p.wave!, depth: { ...p.wave!.depth } }` outputs 5 at the same phase. The patch's exposed options should either be read-only or describe what the patch actually plays.
- evidence: read
- severity: low
- fix:
- size: design
- cause: exposed mutable options are cached by identity
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 9 findings, files read: 6 -->
