## A jump at the end of an exact trace loses its endpoint value
- where: src/engine/trace/trace.ts:120 (traceMix)
- scenario: Trace a one-cycle square wave of depth 1 from 0 through exactly half its duration. Samples inside that stretch are +1, so the final point is +1 and the run is exact, but the mix reads -1 at the requested end. The endpoint needs both sides of the jump.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint extrapolated from the interior only
- confidence: sure

## A nonempty window can return NaN for a constant numeric channel
- where: src/engine/trace/trace.ts:118 (traceMix)
- scenario: Trace an idle sum channel from 1 to 1.0000000000000002. Both third-point reads round to the same time, making the slope 0/0. Both values become NaN and exact stays true instead of returning the channel's rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interpolation assumes distinct representable probe times
- confidence: sure

## Relative jump deduplication erases real changes on large-valued channels
- where: src/engine/trace/trace.ts:102 (traceMix)
- scenario: A position channel alternates between 1000000000 and 1000000001 in a square wave. At the change, the two values compare equal within the relative tolerance, so the earlier endpoint is overwritten. The plateau leading up to the change becomes a slope even though exact is true.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: relative tolerance merges distinct projected states
- confidence: sure

## Stepped keyframes bypass the breakpoint budget
- where: src/engine/trace/trace-plan.ts:168 (shapeOf)
- scenario: A two-key track with steps(10000000) fitting in the trace window passes MOST because only the keys are counted, then allocates nearly ten million knots. A step count greater than 2^53 can also make the counter stop advancing. The planner should fall back to the grid before enumerating the jumps.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: step subdivisions omitted from breakpoint count
- confidence: sure

## Clock remaps can turn an exact trace into a line through a reversal
- where: src/engine/trace/trace-plan.ts:63 (shapeOf)
- scenario: Cue a two-key numeric ramp with remap { curve: { linear: [0, 1, 0] }, length: 400 } and trace from 0 to 390 ms. The voice reaches the final key at 200 ms and then reverses, but the planner sees a plain linear track, adds no knot at 200, and marks its single interpolated line exact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: planner uses the voice clock without its source remap
- confidence: sure

## Easing bends can disappear between the probes used to detect them
- where: src/engine/trace/trace-fit.ts:44 (bowsOver)
- scenario: Give a 0-to-1 keyframe segment the easing { linear: [0, [0, 0.28], [1, 0.29], [0, 0.30], 0] }. The pulse lies between the detection probes, so bowsOver discards the curve. traceMix takes its unchecked straight-line path and reports exact, even though the value reaches 1 at phase 0.29.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace.ts
- size: design
- cause: finite samples used to prove that an easing is straight
- confidence: sure

## Traces of a single instant incorrectly report approximation
- where: src/engine/trace/trace.ts:92 (traceMix)
- scenario: Ask for trace(now, now) of a bounded numeric channel or one with a function-weighted voice. The one value comes directly from the projection, but exact is false even though the value matches at every time in the window.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shape eligibility used for a point with no interpolation
- confidence: sure

## A retained trace keeps every subject ever queried alive
- where: src/engine/trace/trace.ts:40 (traceMix)
- scenario: Keep a trace of an idle mix and use it to inspect a stream of temporary object subjects while the mix is unchanged. Both the plan and pose maps strongly retain every subject and its cached data after the caller drops the subject and run. The trace remains valid and accumulates entries with no eviction or weak object keys.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded strong per-subject caches
- confidence: sure

## Pass enumeration can hang when the voice starts beyond the safe integer range
- where: src/engine/trace/trace-plan.ts:150 (shapeOf)
- where: src/engine/trace/trace-plan.ts:188 (shapeOf)
- scenario: Cue an endlessly looping one-millisecond numeric keys patch or wave with seek set to 2^53, then trace a 4 ms window at its start. The pass-count budget sees only a handful of passes, but pass++ cannot advance from 2^53, so the trace never finishes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pass loop assumes adjacent integers are representable
- confidence: sure

## The fallback silently drops near-edge grid samples on fine grids
- where: src/engine/trace/trace.ts:133 (traceMix)
- scenario: Trace an unknown-shape channel on a 0.000004 ms window with grid set to 0.0000001 ms. The fallback skips roughly ten grid reads at each edge, even though the outer endpoints are read directly and need no nudging. The output can therefore miss changes the requested grid would have captured.
- evidence: read
- severity: low
- fix:
- size: function
- cause: endpoint nudge also filters the sampling grid
- confidence: sure

## Files read

src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts

<!-- done: 10 findings, files read: 3 -->
