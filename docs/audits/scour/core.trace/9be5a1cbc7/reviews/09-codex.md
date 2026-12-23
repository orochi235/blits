## An exact grid trace reports the previous cell's value at its final boundary
- where: src/engine/trace/trace-steps.ts:24 (stepRun)
- scenario: With a 100 ms grid and a voice returning its elapsed time, trace from 0 to 300. The boundary list excludes 300 and stepRun appends the held value 200 there, while project(300) gives 300. The final time needs both the left limit and the actual endpoint value.
- evidence: read
- severity: medium
- size: function
- cause: endpoint filled from the held cell without reading it
- confidence: sure

## A trace spanning a grid toggle treats ungridded motion as held values
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: Run a linear voice, turn on a 100 ms mix grid at time 100, then trace 0 through 300 without a trace grid. boundariesIn returns an array because part of the window is gridded. The trace holds the value at 0 until 100 and calls it exact, even though projection changes continuously from 0 to 100. Turning the grid off inside the window has the same problem for the tail.
- evidence: read
- severity: medium
- size: design
- cause: a window with any gridded segment is assumed gridded throughout
- confidence: sure

## A trace with an explicit coarse grid can be refused because of an unused finer mix grid
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: On a mix gridded at 1 ms, trace a 20 minute window with a 1000 ms trace grid. Only 1201 samples are requested, but enumerating the mix's unused boundaries throws at a million. The explicit grid path only needs to know whether a mix grid affects the window.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: full boundary enumeration before choosing the sampling path
- confidence: sure

## A voice ramping out of a pause can lose the bend it paused inside
- where: src/engine/trace/trace-plan.ts:132 (shapeOf)
- scenario: Cue a 400 ms sine wave, pause its voice at elapsed 100 ms, then ramp its rate from 0 to 1 over 100 ms. Trace from the ramp's start through some time after the ramp and before the end of the pass. The pass began below the ramp's anchor elapsed, so nextReach returns Infinity for its start. The sine bend gets an infinite lower bound and is ignored. After the ramp itself ends, trace extrapolates a straight line from two interior reads of the sine and marks that stretch exact. Eased keys, tween and closed-form law stretches use the same inverse for their lower bounds.
- evidence: read
- severity: medium
- size: function
- cause: an unreachable past start becomes an infinite lower bound for an active bend
- confidence: sure

## Trace fitting runs a user easing outside the mix's read guard
- where: src/engine/trace/trace.ts:155 (traceMix)
- scenario: Trace numeric keys with a function easing that calls the same mix's touch() when evaluated. After the initial projection sample, bowsOver evaluates the easing directly via the planned bend, outside the projection and with the live mix's read depth at zero. The callback can invalidate the live mix instead of being refused. A returned Bend.off can also invoke the same easing directly later.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace-envelope.ts
- size: design
- cause: direct evaluation of planned basis functions outside guarded reads
- confidence: sure

## Retaining a trace also retains every string subject it has ever sampled
- where: src/engine/trace/trace.ts:44 (traceMix)
- scenario: Use a string-keyed mix as in the trace tests and retain one trace of a fixed window while inspecting successive pages of distinct IDs. Even with each result discarded, poses keeps a strong entry and all the cached sampled poses for each ID. Plans and motion first runs can also accumulate strong entries. The per-run point cap leaves this count unbounded, and the caller has no trace eviction operation.
- evidence: read
- severity: medium
- size: function
- cause: unbounded primitive-key storage for per-subject caches
- confidence: sure

## A default trace can reject a long window whose mix grid has few points
- where: src/engine/trace/trace.ts:36 (traceMix)
- scenario: Give a mix a one-second grid and trace a two-hour window without a trace grid. About 7201 cell samples are needed, but the unused 5 ms fallback interval triggers the million-point check before the mix grid path is chosen.
- evidence: read
- severity: low
- size: function
- cause: point cap applied to an unused fallback interval
- confidence: sure

## Reusing an options object can change how an already-created trace samples
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: On a gridded mix create a trace with an empty TraceOptions object, then set its grid property to 25 to create another trace. Without any change to the mix, the first trace now takes the approximate path and uses its captured default interval of 5 ms. The first trace should still use the mix's cells.
- evidence: read
- severity: low
- size: line
- cause: grid presence read lazily while the interval is captured
- confidence: sure

## A continuous easing with a vertical tangent is drawn with an endpoint jump
- where: src/engine/trace/trace-fit.ts:39 (bowsOver)
- scenario: Trace keys from 0 to 100 with bends and cubic Bezier easing { bezier: [0, 1, 0, 1] }. At the start the ease is continuous and equals 0, but its progress at EDGE is about 0.003 because the Bezier's x parameter is cubed. The fit uses that interior sample to anchor its chord, then forces the bend to return 0 at u = 0. This makes the fitted starting point about 0.3, so trace emits a duplicate start point implying a jump and an off(u) with a nonzero right limit, while the projected voice starts continuously at 0.
- evidence: read
- severity: medium
- size: function
- cause: near-edge samples used as one-sided limits for a steep continuous bend
- confidence: sure

## An exact trace misses cells introduced by a grid change recorded ahead
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: With history and a tape, start a clock voice on a 100 ms mix grid, change the grid to 50 ms at mix time 100, sync through 300, and seek back to 0. Trace 0 through 300. The boundary list is built from the restored 100 ms grid, but projection replays the 50 ms setting. The trace holds the 100 ms sample through 150, where projection takes a new sample, and still reports exact.
- evidence: read
- severity: medium
- size: design
- cause: grid boundaries taken from the live timeline while sampled poses replay future calls
- confidence: sure

## Files read

src/engine/trace/trace-envelope.ts
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace-steps.ts
src/engine/trace/trace-time.ts
src/engine/trace/trace.ts

<!-- done: 10 findings, files read: 6 -->
