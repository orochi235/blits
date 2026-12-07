## A short custom easing pulse can disappear from a run labeled exact
- where: src/engine/trace/trace-fit.ts:44 (bowsOver)
- scenario: Ease a numeric key segment with a smooth bump supported between phases 0.46 and 0.48 added to linear easing. All of the basis probes miss the bump, so the easing is treated as straight and trace extrapolates from two more points that also miss it. The result claims exactness and omits the bump even with bends enabled.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: design
- cause: finite probing used to certify arbitrary easing functions
- confidence: sure

## The step count bypasses the breakpoint budget
- where: src/engine/trace/trace-plan.ts:149 (shapeOf)
- scenario: Trace one numeric segment eased with steps(10000000) over 1000 ms on the default grid. The guard counts the track's stops, so the planner still iterates ten million times and can retain nearly that many knots. It should fall back to the grid when the step jumps exceed the breakpoint budget.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: generated step jumps excluded from the budget
- confidence: sure

## An exact trace misses a jump at the window's final time
- where: src/engine/trace/trace.ts:120 (traceMix)
- scenario: Trace from 0 to 500 ms for a live 1000 ms square wave with phase 0, one cycle and depth 1. The final endpoint extrapolates the +1 plateau from the left, while project(500) reads -1 at the half-cycle. A trace starting at that time reports -1. The ending trace needs the endpoint value as well as the left limit to represent the jump.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint extrapolation only reads the interior side
- confidence: sure

## Jump deduplication erases visible steps on large numeric baselines
- where: src/engine/trace/trace.ts:102 (traceMix)
- scenario: A sum channel near 10000000 jumps by 5 halfway through a steps(2) key interval. The relative tolerance is about 10, so the second value overwrites the first at the same timestamp and the preceding plateau becomes a ramp in an exact run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: relative tolerance merges distinct one-sided values
- confidence: sure

## Remapped keys and waves can produce the wrong shape in an exact trace
- where: src/engine/trace/trace-plan.ts:114 (shapeOf)
- scenario: Cue 1000 ms keys with a linear ramp from 0 to 100 and a remap curve u => u * u over the full duration. Project reads 25 at 500 ms. The planner lays out the original linear segment on the remap's clock, with no bend, so the two interior reads produce a line that gives about 27.78 at 500 ms and is labeled exact even when bends are requested.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: breakpoints and bend functions ignore the voice remap
- confidence: sure

## A large baseline can cause a fitted bend to be discarded
- where: src/engine/trace/trace-fit.ts:101 (fitBent)
- scenario: Add a sine wave of depth 0.5 to a constant sum contribution of 1000000000. Over one cycle the fit resolves the wave with a bend coefficient near 0.5, but the baseline makes tol about 1. The fit reports flat, so trace omits the wave from a run labeled exact even when bends are enabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bend suppression scales with the absolute channel value
- confidence: sure

## Grid fallback drops interior grid points near the window endpoints
- where: src/engine/trace/trace.ts:136 (traceMix)
- scenario: Trace a procedural patch over [0, 0.000004] ms with grid 0.0000001 ms. The window endpoints are read directly, but the loop drops all grid points within 0.000001 ms of either end. A short pulse at the fifth grid point is missed even though it lies on the requested grid and there is no breakpoint to nudge around.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one-sided breakpoint margins are applied to window endpoints
- confidence: sure

## A one-point trace reports a direct value as inexact
- where: src/engine/trace/trace.ts:92 (traceMix)
- scenario: Trace [50, 50] on a max channel. The single value is exactly the projection at 50, which covers the entire window, but exact is false because the channel cannot be certified between samples.
- evidence: read
- severity: low
- fix:
- size: line
- cause: interpolation eligibility is reused for a window without interpolation
- confidence: sure

## The straight-line path divides by zero when its two probe times round together
- where: src/engine/trace/trace.ts:118 (traceMix)
- scenario: On a mix synced at 0 with a resting sum channel, trace [32768, 32768.000000000015]. The window is two representable time increments wide, so the two one-third probes both round to its midpoint. The rest is numeric at every time, but the fitted slope is 0/0 and the exact run contains NaN at both endpoints.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interior probe times assumed distinct in floating point
- confidence: sure

## Breakpoint planning can hang at a pass index that cannot be incremented
- where: src/engine/trace/trace-plan.ts:150 (shapeOf), src/engine/trace/trace-plan.ts:188 (shapeOf)
- scenario: Cue endlessly looping 1 ms keys or a wave with seek: 9007199254740992 and trace the first millisecond after cue. The initial and final pass indices round to the same number, passing the budget check, but pass++ never changes that number. The call never returns instead of falling back to grid reads.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pass loop counter can exceed the safe integer range
- confidence: sure

## Files read

src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts

<!-- done: 10 findings, files read: 3 -->
