## Exact stepped traces miss changes at their final boundary
- where: src/engine/trace/trace-steps.ts:23 (stepRun)
- scenario: Trace 0–100 ms on a 100 ms mix grid while a ramp is changing. The boundary list excludes 100, so the last point repeats the reading at 0 even though project(100) reads the next cell. The run should preserve the left limit and the actual endpoint, which can differ.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: exclusive boundary enumeration combined with a held terminal value
- confidence: sure

## A window with the mix grid enabled for only part of it is marked exact
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: Start a linear keys ramp with a 20 ms grid, disable the grid at 50 ms, and trace across 0–100 ms with history and no trace grid option. The trace takes the stepped path and extends the value at the grid change through 100 ms, even though subsequent projections follow the continuous ramp.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: a non-null boundary list means some gridded time, but the caller assumes full coverage
- confidence: sure

## Trace caches retain every primitive subject queried
- where: src/engine/trace/trace.ts:44 (traceMix)
- scenario: Keep one trace while inspecting successive string IDs in a virtualized list. Each distinct ID retains its sampled poses and, when shape planning is enabled, its plan for the trace's lifetime. The per-run point cap does not cap the number of IDs, and dropping an ID from the mix cannot release the trace's private entries.
- evidence: read
- severity: low
- fix:
- size: design
- cause: unbounded strong cache for primitive subject IDs
- confidence: sure

## A scheduled fade override changes the planned natural fade even when the schedule loses
- where: src/engine/trace/trace-envelope.ts:49 (envelopeOf)
- scenario: Cue a 100 ms constant keys voice with a 100 ms natural fade-out, then schedule a zero-duration fade at 300 ms. Move skips the scheduled fade and starts the 100 ms natural fade when the voice ends. The planner uses the skipped override for the natural fade and omits the 200 ms breakpoint, so a trace across 0–300 ms returns a wrong line marked exact. With `freeze: 'before'`, the planner instead picks the scheduled fade even though the forward exit still does not freeze.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled fade duration leaks into the natural fade and the exit-freeze test checks both ends
- confidence: sure

## An explicit coarse trace grid can be rejected by the mix's finer grid
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: Trace a 20-minute window on a mix with a 1 ms grid, passing `{ grid: 1000 }` to request 1,201 projection samples. Trace enumerates the mix's 1.2 million cell boundaries and throws before it reaches the path that uses only the caller's grid.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: unconditional cell enumeration for a sampling mode that discards the cell list
- confidence: sure

## Resuming a stopped voice with a rate ramp loses its current easing stretch
- where: src/engine/trace/trace-plan.ts:128 (shapeOf)
- scenario: Pause a nonlinear tween partway through its segment by setting its handle rate to zero, then ramp the handle back to rate 1. Trace from the resume time through the end of the segment. The clock's next-crossing query returns Infinity for the already-passed segment start. The resulting bend has an infinite lower bound and never overlaps the trace window. Once the rate ramp ends, the trace draws a straight line marked exact through the remaining eased motion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a future crossing is used as the lower bound of an already-running bend
- confidence: sure

## A retained trace serves stale poses after a gain write
- where: src/engine/trace/trace.ts:79 (traceMix)
- scenario: Read a constant contribution of 10 through a trace, set `mix.gain = 0` without syncing, and read the same subject and channel again. Cached poses still give 10 while fresh subjects and projections give the rest value. The gain setter promises to take effect on the next read and advances the mix frame without advancing the field revision used here.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache invalidation tracks input touches but omits the frame advanced by gain writes
- confidence: sure

## A clipped fade can acquire an exact jump where its weight is still rising
- where: src/engine/trace/trace-envelope.ts:91 (envelopeOf)
- scenario: Fade in a constant contribution over 100 ms with weight 1 and the supported easing `{ linear: [0, 2] }`. The actual weight rises to 1 at 50 ms and then stays there. Trace 49.5–100 ms. The easing's authored knots omit the clamp crossing, and every interior fit and check sample is on the plateau. The trace marks the run exact and shows an immediate jump from 0.99 to full weight at the window start instead of a rise over the next 0.5 ms.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-fit.ts
- size: function
- cause: the envelope omits clamp crossings and the fit accepts a constant from interior samples
- confidence: sure

## Files read

src/engine/trace/trace-envelope.ts
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace-steps.ts
src/engine/trace/trace-time.ts
src/engine/trace/trace.ts

<!-- done: 8 findings, files read: 6 -->
