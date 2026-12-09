## An exact trace reports the wrong value at an interior descending square-wave jump
- where: src/engine/trace/trace.ts:135 (traceMix)
- scenario: Cue a 100 ms square wave with phase 0.75, cycles -1, and unit depth on a sum channel, then trace 0–90 ms. At 25 ms the phase is exactly 0.5 and project returns -1. The adjacent stretches yield the pair [-1, +1] at 25 ms, so reading the jump's second point gives +1 even though the run claims exactness. The endpoint reads already handle this boundary when it is the start or end of the window.
- evidence: read
- severity: medium
- fix: src/types/trace.ts, test/trace-helpers.ts
- size: design
- cause: interior jumps assume the exact-time value belongs to the right-hand stretch
- confidence: sure

## A sampled run smears a known jump at the window end
- where: src/engine/trace/trace.ts:155 (traceMix)
- scenario: Trace a looping 100 ms quadratic keyframe rise from 0 to 100 on a sum channel over [0, 100] with grid 20 and default bends. The quadratic span uses the grid and appends the next loop's value of 0 at 100 ms as its only endpoint there. The last segment slopes down from 64 at 80 ms even though the voice is still rising toward 100 until the loop boundary. The run can retain the known jump by giving the incoming and actual endpoint values at 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback substitutes the point value for the incoming limit at the window end
- confidence: sure

## Opaque easings with distinct shapes can be collapsed into one exact fitted bend
- where: src/engine/trace/trace-fit.ts:56 (bowsOver)
- scenario: Cue two 100 ms frozen keyframe rises on the same sum channel. Ease the first with u => u*u, and the second with u => u*u + Math.max(0, 0.005 - Math.abs(u - 0.015)) * 100. Request bends over [0, 100]. The two bows coincide at all rank and fit probes, so the second bow is dropped and the first one fits the sum at every checked time. At 1.5 ms the returned exact run omits the second easing's half-height peak.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled linear dependence is treated as proof for opaque curves
- confidence: sure

## A piecewise-linear fade can lose a short peak and still be labeled exact
- where: src/engine/trace/trace-plan.ts:137 (shapeOf)
- scenario: Fade a constant unit sum contribution in over 100 ms with ease { linear: [[0, 0], [0.01, 0.01], [0.5, 0.015], [0.02, 0.02], [1, 1]] }. Trace the fade from 0 to 100 with bends. The planner adds only the fade's outer boundaries, so its basis and value probes miss the triangle between 1 and 2 ms. The returned run is effectively the straight fade and says exact, but project at 1.5 ms returns 0.5.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-envelope.ts
- size: function
- cause: fade planning omits known easing breakpoints
- confidence: sure

## A retained trace grows its projection cache for every distinct stagger time
- where: src/engine/trace/trace.ts:36 (traceMix)
- scenario: Keep a trace for a paused mix while inspecting successive object subjects in a staggered looping keyframe animation. Distinct delays in the same window yield distinct knots and probe times on every query. Dropping each subject and its run allows the weak pose and plan entries to disappear, but every projection remains strongly reachable from the trace, including its copied mixers and voices. The per-grid limit does not bound this growth across calls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded cross-subject cache keyed by probe time
- confidence: sure

## A retained trace keeps every primitive subject's plan and poses indefinitely
- where: src/engine/trace/trace.ts:37 (traceMix)
- scenario: Inspect successive string-keyed subjects through one paused trace, even with no stagger so all subjects share the same projection times. Each string ID is stored strongly with its plan and all sampled poses, and the trace has no eviction or way to forget IDs. Memory grows with every distinct ID queried over the life of the trace even when the caller releases the runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded strong per-subject caches
- confidence: sure

## Epoch-based clocks can turn a real keyframe corner into a window-start jump
- where: src/engine/trace/trace-plan.ts:86 (shapeOf)
- scenario: Use the documented Date.now() clock and cue a 100 ms sum-channel keyframe patch at T near 1.8e12 ms, with values 0 at phases 0 and 0.5 and 100 at phase 1. Trace [T+49, T+60]. The breakpoint at T+50 gets discarded by the roughly 1.8 ms end slack even though it is thousands of representable time increments inside the window. Both interior reads land on the rising side, so the trace extrapolates that line backward, adds a spurious jump at T+49, and claims exactness.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: line
- cause: breakpoint slack grows with the absolute clock origin
- confidence: sure

## Files read
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts
<!-- done: 7 findings, files read: 3 -->
