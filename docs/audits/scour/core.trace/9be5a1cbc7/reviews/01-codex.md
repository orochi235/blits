## An exact trace can start with a value the mix does not show
- where: src/engine/trace/trace.ts:113 (traceMix)
- scenario: Trace a 100 ms square wave with depth 1, phase .75 and cycles -1 from 25 to 50 ms. Projection at 25 ms reads phase .5 and returns -1, but the interior reads are on the +1 side. The exact straight path extrapolates +1 back to the start and never reads its actual value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: window edges reconstructed only from interior reads
- confidence: sure

## A window two floating-point steps wide can return exact NaNs for a constant
- where: src/engine/trace/trace.ts:115 (traceMix)
- scenario: With an idle numeric sum channel at rest 0, trace from 1 to 1 + 2 * Number.EPSILON. Both interior thirds round to the same midpoint. This gives a zero denominator and returns two NaNs marked exact instead of the constant 0.
- evidence: read
- severity: low
- fix:
- size: line
- cause: coincident interpolation probes
- confidence: sure

## A stepped key bypasses the breakpoint budget
- where: src/engine/trace/trace-plan.ts:165 (shapeOf)
- scenario: Cue a two-stop numeric keys patch with a valid CSS steps(10000000, end) easing on the second stop, then trace its full pass on the default grid. The budget counts key stops but the planner still iterates and accumulates roughly ten million jump candidates before sampling. It should fall back to the grid once the per-voice breakpoint budget is exceeded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: step subdivisions omitted from breakpoint budget
- confidence: sure

## A voice remap can make a supposedly exact straight run curved
- where: src/engine/trace/trace-plan.ts:65 (shapeOf)
- scenario: Cue a two-stop ramp from 0 to 100 over 100 ms with remap { curve: u => u * u } and trace the first 90 ms. Projection evaluates the patch at the squared phase, but the planner uses the unmapped clock and classifies the entire interval as a straight stretch. The extrapolated line is marked exact.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: voice remap omitted from shape eligibility
- confidence: sure

## A localized easing can disappear between the bend probes
- where: src/engine/trace/trace-fit.ts:44 (bowsOver)
- scenario: Use a numeric two-stop keys patch from 0 to 100 with a piecewise-linear easing that passes through (0, 0), (.01, .01), (.015, .5), (.02, .02), and (1, 1). Every bow probe and the endpoint inset reads the identity portion. The bend is dropped, and the straight path reports about 1.5 at phase .015 instead of 50, even with bends enabled.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace.ts
- size: design
- cause: finite probe agreement treated as proof of linearity
- confidence: sure

## A large constant offset makes a visible bend count as flat
- where: src/engine/trace/trace-fit.ts:97 (fitBent)
- scenario: Add a constant 1e12 contribution to a quadratic rise from 0 to 100 on the same sum channel. The bow's coefficient is about 25, but the tolerance is about 1000 because it scales with the absolute value. The trace discards the bend even when bends are requested and reports a straight exact run that misses by about 25 at the midpoint.
- evidence: read
- severity: low
- fix:
- size: function
- cause: flatness tolerance scales with the signal offset
- confidence: sure

## Large loop pass numbers can hang trace planning
- where: src/engine/trace/trace-plan.ts:150 (shapeOf)
- scenario: Cue a 1 ms numeric keys loop with loop: true and seek: 2 ** 53, then trace the first millisecond at its start. The first and last pass indices round to 2 ** 53, so the budget admits one pass. Incrementing that index leaves it unchanged and the loop never exits. The wave pass loop at line 188 has the same failure mode.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked pass index precision
- confidence: sure

## Trace planning can use a different stagger answer from its projections
- where: src/engine/trace/trace-plan.ts:90 (shapeOf)
- scenario: On a keys voice with no named subjects, give an unseen subject a stagger callback that returns 100 ms on its first call and 200 ms on subsequent calls. The API says the answer is taken once on first sight and kept. Planning calls delayAhead with hold false and knots the start at 100 ms, while projection can ask the callback again and start it at 200 ms. A constant nonzero key can then produce an exact line across the actual start.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/engine/voice/stagger/delay.ts
- size: design
- cause: speculative delay answer discarded before projection
- confidence: likely

## A large channel offset erases smaller real jumps
- where: src/engine/trace/trace.ts:102 (traceMix)
- scenario: On a sum channel with a constant contribution of 1e6, add a square wave of depth .1. The two values at the half-cycle breakpoint differ by .2 but the relative deduplication threshold is about 1. The trace overwrites the left value with the right one, turning the constant interval leading to the jump into a slope while keeping exact true.
- evidence: read
- severity: low
- fix:
- size: function
- cause: jump deduplication scales with the absolute channel level
- confidence: sure

## A small requested grid loses samples near the window endpoints
- where: src/engine/trace/trace.ts:132 (traceMix)
- scenario: Trace an unshaped channel from 0 to 0.00002 ms with grid 0.0000001 ms. The fixed 0.000001 ms edge exclusion skips roughly ten grid points at each end, although the window endpoints are read directly and the caller requested the finer sampling.
- evidence: read
- severity: low
- fix:
- size: function
- cause: edge exclusion independent of grid spacing
- confidence: sure

## Reversing a beginless loop to run forward hides its negative-pass boundaries
- where: src/engine/trace/trace-plan.ts:145 (shapeOf)
- scenario: Cue a 100 ms looping 0-to-100 keys ramp at rate -1. At mix time 175 ms its own clock reads -175. Set its rate to +1 and trace the next 150 ms. Projection keeps playing the negative passes and wraps at own time -100, but the planner starts enumeration at pass 0 and reports an exact straight run across the wrap. Wave planning also clamps its first pass to zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward planning assumes every loop begins at pass zero
- confidence: sure

## A retained trace caches every subject it ever reads
- where: src/engine/trace/trace.ts:40 (traceMix)
- scenario: While the mix is paused and unchanged, reuse a trace to read a succession of transient object subjects. Even after the caller drops each subject and run, the trace's strong Maps retain the subject, its plan and every sampled pose until the trace itself is dropped. The time-grid limit does not bound growth across subjects.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded strong subject caches
- confidence: sure

## A returned bend changes when the voice's rate is edited
- where: src/engine/trace/trace-plan.ts:99 (shapeOf)
- scenario: Obtain an exact bent run for a quadratic keys ramp and evaluate its Bend.off at the midpoint. Set the handle rate to zero without syncing or cueing, then evaluate the same Bend.off again. Its closure reevaluates the easing through the now-stopped live voice clock using the old fit coefficients and old endpoints, so the already-returned run changes during the trace's documented validity window.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: returned basis functions close over the mutable live clock
- confidence: sure

## Files read
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts

<!-- done: 13 findings, files read: 3 -->
