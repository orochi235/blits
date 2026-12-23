## A gridded trace returns the previous cell's value at its final boundary
- where: src/engine/trace/trace-steps.ts:24 (stepRun)
- scenario: Trace 0–100 on a mix with a 20 ms grid and a linear voice still moving through 100. boundariesIn excludes 100, and stepRun writes the value held since 80 at 100. The exact run should end with the value projected at 100, preserving the preceding cell's left limit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: terminal value carried forward instead of read
- confidence: sure

## A trace spanning grid-off and grid-on periods treats the continuous portion as held
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: Start a moving tween with a 20 ms grid, sync to 60, turn the grid off, and trace 0–100 without a grid override. The boundary list still exists because some of the window is gridded, so the run holds the value at 60 through the rest of the window and claims exactness even as the tween advances.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: any gridded region selects the step path for the entire window
- confidence: sure

## A coarse explicit trace grid can still hit the mix's fine-grid point limit
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: On a mix gridded at 1 ms, trace 0–1,100,000 with `{ grid: 1000 }`. The requested trace needs 1,101 samples, but traceMix enumerates the mix's cell boundaries before checking whether it will use them and throws at the million-point limit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit sampling still enumerates unused mix boundaries
- confidence: sure

## A freeze-before voice's natural fade loses to a later scheduled fade in the trace plan
- where: src/engine/trace/trace-envelope.ts:42 (envelopeOf)
- scenario: Cue a constant numeric keys voice for 100 ms with `freeze: 'before'` and a 100 ms fade out. Schedule another fade at 300 and trace 0–250. The forward-playing voice naturally fades at 100–200, but envelopeOf treats the before-freeze as grounds for selecting the 300 ms fade. The planner misses the fade endpoint and can claim an exact line across the fade and the subsequent rest.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: checks either freeze flag instead of freeze at the forward exit
- confidence: sure

## A scheduled fade's duration overrides an earlier natural fade in the trace plan
- where: src/engine/trace/trace-envelope.ts:53 (envelopeOf)
- scenario: Cue a 100 ms constant keys voice with a natural 100 ms fade out, then schedule `fade({ at: 300, over: 0 })` and trace 0–250. The engine ignores the later fade and naturally fades from 100 to 200. The planner correctly selects the natural end time but uses the scheduled fade's zero duration, so it omits the end at 200 and interpolates across both motion and rest as an exact line.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: natural exit reuses the overridden duration for a different fade
- confidence: sure

## A coarse mix grid is rejected based on the unused default trace interval
- where: src/engine/trace/trace.ts:36 (traceMix)
- scenario: Trace two hours on a mix whose own grid is 1,000 ms, omitting the trace grid. The mix grid needs only 7,201 reads, but the point limit is applied to the unused 5 ms default and refuses the window before the step path is selected.
- evidence: read
- severity: low
- fix:
- size: function
- cause: point budget uses the default interval before choosing the sampling path
- confidence: sure

## A gain write leaves previously traced subjects at their old gain
- where: src/engine/trace/trace.ts:79 (traceMix)
- scenario: Trace a voice with a steady contribution of 1, read subject A, then set mix.gain to 0 without syncing, cueing, or touching. Read A again and read a previously unseen subject B on the same retained trace. A's cached poses still give 1 while B gives 0, although the gain is documented to apply on the next read on every path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pose and plan caches only invalidate on field revision
- confidence: sure

## A retained trace accumulates poses and plans for every string subject it reads
- where: src/engine/trace/trace.ts:44 (traceMix)
- scenario: Keep one trace on a stationary mix while graphing successive string IDs in a browser or virtualized list. Each transient ID remains in Store's strong map with its sample poses and plan, even after the consumer drops the run. The trace's per-window point limit does not bound the number of retained subjects.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded strong caches for value-keyed subjects
- confidence: sure

## Files read

src/engine/trace/trace-envelope.ts
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace-steps.ts
src/engine/trace/trace-time.ts
src/engine/trace/trace.ts
<!-- done: 8 findings, files read: 6 -->
