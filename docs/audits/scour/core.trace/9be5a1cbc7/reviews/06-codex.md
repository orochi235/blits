## An earlier sampled stretch can suppress the final projected value
- where: src/engine/trace/trace.ts:157 (traceMix)
- scenario: Trace one 100 ms looping keys pass with an ease-in rise over the first half and a linear rise over the second, leaving bends off. The first half sets exact to false, so the straight second half ends at the value just before the loop resets and the run omits the reset value at 100 ms. The last point should include the value that project(100) reads.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: line
- cause: endpoint read gated on whole-run exactness
- confidence: sure

## An exact run can omit the value at a shared keyframe
- where: src/engine/trace/trace.ts:130 (traceMix)
- scenario: Use a 100 ms keys voice with values 0, 10 and 20 at phases 0, 0.5 and 1. Give the middle stop an easing of { steps: 1, jump: 'end' } and the final stop { steps: 1, jump: 'start' }. The value immediately before 50 ms is 0, the projection at 50 ms is 10, and the value immediately after is 20. The trace reports exact but only writes 0 and 20 at 50 ms. It needs to preserve the point value or report that the run cannot represent it exactly.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/types/trace.ts
- size: design
- cause: internal knots read only their one-sided limits
- confidence: sure

## A trace on an epoch clock drops real breakpoints near its window ends
- where: src/engine/trace/trace-plan.ts:86 (shapeOf)
- scenario: Sync with Date.now(), a host clock documented in the schema. Cue a constant nonzero keys voice to start at mix.now + 1 ms and trace from mix.now for 100 ms. The absolute-time slack is about 1.8 ms, so the start knot is discarded. Both straight-line probes see the active value, and the run can report exact while showing the voice as active throughout the 1 ms wait.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace.ts
- size: function
- cause: endpoint slack scales far beyond clock rounding
- confidence: sure

## Two custom easings can lose a local change when the fitter discards a bend
- where: src/engine/trace/trace-fit.ts:56 (bowsOver)
- scenario: Sum two 100 ms looping keys ramps with bends enabled. Give the first a quadratic easing and the second the same quadratic with a smooth accent confined to phases 0.12 through 0.17. The basis probes see identical curves and discard the second, then the three fit reads and check also miss the accent. The trace reports exact and reconstructs only the two quadratic contributions, omitting the accent.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-fit.ts
- size: line
- cause: sampled dependence treated as identity for opaque curves
- confidence: sure

## Sampled spans can read the wrong side of a loop reset on an epoch clock
- where: src/engine/trace/trace.ts:147 (traceMix)
- scenario: Sync with Date.now(), loop a 100 ms keys ramp eased from 0 to 10, and trace two passes at the default grid with bends off. At the interior reset the pre-reset read subtracts 0.000001 ms, which rounds back to the reset time at epoch magnitudes. The trace gets 0 for both sides and interpolates down toward 0 over the last grid interval, losing the jump from 10.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: function
- cause: boundary nudge is smaller than a representable time step
- confidence: sure

## A retained trace holds every primitive subject it has read
- where: src/engine/trace/trace.ts:37 (traceMix)
- scenario: Retain a trace of a stationary mix while browsing subjects keyed by string IDs. Each new ID is stored strongly in the pose and plan caches, and time projections can retain subject records too. The caller can discard each ID and its run, but the trace keeps accumulating entries even though its window and the size of each run are fixed. It offers no way to release those entries while continuing to use the trace.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: design
- cause: trace-lifetime caches have no eviction for primitive keys
- confidence: sure

## A fitted fade can show negative weight where the mix clamps it to zero
- where: src/engine/trace/trace-plan.ts:241 (shapeOf)
- scenario: Fade in a constant positive keys contribution over 100 ms with weight 1, using fade easing { bezier: [0.4, -0.05, 0.6, 1] }, and request bends for the full fade. The easing briefly dips below zero near the start, before the first fit read. Projection clamps the weight there, but the fade basis uses the unclamped envelope and passes the later fit and check reads. The trace claims exact and reconstructs a negative contribution in the initial part of the fade.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace-envelope.ts
- size: function
- cause: fade basis omits weight clamping
- confidence: sure

## Files read

src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts

<!-- done: 7 findings, files read: 3 -->
