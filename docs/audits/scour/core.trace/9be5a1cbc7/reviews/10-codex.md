## Exact gridded runs miss a change at the window's final boundary
- where: src/engine/trace/trace-steps.ts:23 (stepRun)
- scenario: On a 100 ms mix grid, trace a linear looping ramp from 0 to 100 with no trace grid. The boundary collector excludes 100, and stepRun copies the held value from 0 to the final point. project(100) reads the new cell, so the final point should show its new value, with the previous value as its left limit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: terminal point uses held value
- confidence: sure

## A window spanning gridded and continuous time is reported as exact steps
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: Play a looping linear ramp with a 100 ms grid, turn the mix grid off at 200 ms, and trace 0 to 350 without an explicit grid. boundariesIn returns a list because the grid was on in part of the window. stepRun holds the value from 200 through the continuous tail and reports exact, even though project(250) reads the ramp at 250.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: any gridded interval selects exact steps for the entire window
- confidence: sure

## An explicit coarse trace grid can be refused because of unused mix-grid boundaries
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: Trace 0 to 20000 ms with { grid: 100 } on a mix whose sampling grid is 0.01 ms. The requested run needs 201 samples, but boundariesIn enumerates the mix's cells and throws after a million before the explicit sampling path runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional cell enumeration
- confidence: sure

## A nonnumeric key track discards exact breakpoints for numeric sibling tracks
- where: src/engine/trace/trace-plan.ts:235 (shapeOf)
- scenario: Key a numeric sum channel x and a string last channel label in the same 100 ms patch, with x changing slope at 32 ms. Tracing x on the default 5 ms grid loses the 32 ms corner because the label track aborts the entire plan. Its x run should keep the same exact corner it has when the label track is omitted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: track eligibility applied to the whole voice
- confidence: sure

## A gain write leaves cached trace samples at the previous gain
- where: src/engine/trace/trace.ts:79 (traceMix)
- scenario: Cue a constant x contribution of 8, read a subject through a trace, set mix.gain to 0.5, and read the same subject and a new subject through that trace without a sync, cue, or touch. The cached subject still shows 8 while the new subject and project show 4. Gain is documented to take effect at the next read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: trace invalidation ignores gain writes
- confidence: sure

## A retained trace holds an unbounded cache of primitive subject IDs
- where: src/engine/trace/trace.ts:44 (traceMix)
- scenario: On a paused mix with string subjects, retain one trace and use it to export windows for successive batches of distinct subject IDs. Even after the caller discards each batch's runs, the trace holds every primitive key and its sampled poses. Dropping each batch's output should allow the trace to bound its retained storage.
- evidence: read
- severity: low
- fix:
- size: design
- cause: strong subject caches without eviction
- confidence: sure

## Files read

src/engine/trace/trace-envelope.ts
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace-steps.ts
src/engine/trace/trace-time.ts
src/engine/trace/trace.ts

<!-- done: 6 findings, files read: 6 -->
