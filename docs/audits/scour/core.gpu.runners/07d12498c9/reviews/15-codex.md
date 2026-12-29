## GPU square and saw waves can start on the wrong side of their discontinuity
- where: src/gpu/runners/wave.ts:49 (wavePack)
- scenario: Cue a square wave with `phase: 0.4999999`, default cycles, and `depth: { x: 1 }` on a numeric channel. At voice phase 0 both the authored offset and its f32 rounding are below 0.5, so packing accepts it. The shader then snaps that offset to 0.5 because it lies within its quarter-cycle noise band, returning -1 where CPU playback returns +1. A saw wave at the same offset starts at -1 instead of near +1. This occurs at phase 0, where the discontinuity timing allowance does not apply.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the start check omits the shader's quarter-cycle snap
- confidence: sure

## A delayed Bézier keys segment can pass the precision check and visibly miss the CPU value
- where: src/gpu/runners/key-clock.ts:87 (keyClock)
- scenario: Animate a numeric channel from 0 to 1 over 1000 ms with `delayBy: () => 999.9` and the final stop eased by `{ bezier: [0.96875, 0, 0.03125, 1] }`. At 999.95002 ms the CPU's segment fraction is 0.5002, yielding about 0.5064. The rounded voice phase and rounded start instead give the GPU a fraction of 0.5 and an output of 0.5. The curve passes the local f32 check because its controls are exact and local rounding is small. The clock check accepts the short span because a straight line over it stays within tolerance, even though this curve amplifies the same clock error by roughly 32 near the midpoint.
- evidence: read
- severity: medium
- fix: src/gpu/strays.ts
- size: function
- cause: clock precision checked against a straight line for Bézier easing
- confidence: sure

## The keys clock check misses errors on the extrapolated part of a linear easing
- where: src/gpu/runners/key-clock.ts:78 (keyClock)
- scenario: On a 1000 ms keys patch moving a numeric channel from 0 to 1, use `delayBy: () => 999.9` and final-stop easing `{ linear: [[0, 0.5], [0.01, 0.51]] }`. At 999.91 ms the CPU extrapolates the line at segment fraction 0.1 and returns about -0.4. The packed line's two inputs are 17 f32 steps apart in the voice clock, a span about 1.3% longer than the exact span. The GPU extrapolates that shallower line and returns about -0.395. The mapped-clock check sees only the short span between the easing points, where the error stays within tolerance.
- evidence: read
- severity: medium
- fix: src/gpu/strays.ts
- size: function
- cause: mapped line checks omit extrapolation to segment boundaries
- confidence: sure

## A default one-cycle square wave can switch several f32 phase steps early
- where: src/gpu/runners/wave.ts:17 (runnerFor)
- scenario: Sample a 1000 ms, one-cycle square wave with zero start offset at 499.99985 ms. Its f32 phase is approximately 0.49999985, five f32 steps below 0.5. The shader's noise band snaps it to 0.5 and returns -1. The CPU stays at +1 at the requested phase and one f32 step on either side. This exceeds the permitted discontinuity window even with an exactly representable, default cycle count and start offset.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: quarter-cycle snap band exceeds the phase step allowance
- confidence: sure

## A continuous linear easing can be rejected because its header is mistaken for a jump
- where: src/gpu/runners/key-clock.ts:76 (keyClock)
- scenario: On a 1000 ms numeric keys patch with `delayBy: () => 999.9`, ease a segment from 0 to 1 with `{ linear: [[0, 0], [0, 0.0001], [1, 1]] }`. The two initial points map to the same f32 voice phase and have the same output, so merging the plateau stays within tolerance. The jump check reads the curve header's zero at index 3 as an earlier point at progress 0 and refuses GPU packing with “its easing jumps cannot be distinguished,” although the curve has no jump.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: predecessor lookup crosses the start of the point data
- confidence: sure

## Tween packing accepts continuous easing ramps whose clock rounding visibly changes the result
- where: src/gpu/runners/motion.ts:89 (motionPack)
- scenario: Run a 1000 ms numeric tween from 0 to 1000 with `{ linear: [[0, 0], [0, 0.5], [1, 0.5005], [1, 1]] }` and sample 500.000025 ms after release. The CPU reads about 0.05 on the ramp. The GPU's elapsed high component is 500 ms, giving it a fraction of 0.5 for interpolation and a result of 0 even though the elapsed residual places it inside the ramp. Packing checks the easing's unit output, where this error is only 0.00005, without accounting for the motion's distance. The split point times are used to select the segment but the residual is lost when interpolating within it.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts, src/gpu/wgsl/easing.ts
- size: function
- cause: eased interpolation discards the clock residual after segment selection
- confidence: sure

## Files read

src/gpu/runners/key-clock.ts
src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 6 findings, files read: 5 -->
