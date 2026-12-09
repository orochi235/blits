## A sampled stretch earlier in the run can hide the jump at the window end
- where: src/engine/trace/trace.ts:157 (traceMix)
- scenario: Trace a 100 ms looping keys voice whose first half is eased and whose second half is straight, with different values at phases 0 and 1. End the window at 100 ms and use default options. The eased half makes the run inexact, and the final straight half contributes only its left limit at 100. The last value should be the new pass's phase-0 value from project(100).
- evidence: read
- severity: medium
- fix:
- size: line
- cause: endpoint read is gated on whole-run exactness
- confidence: sure

## The run loses the value exactly at a shared breakpoint when both sides approach a different value
- where: src/engine/trace/trace.ts:116 (traceMix)
- scenario: Sum two 100 ms square waves of equal depth on one channel, starting at phase 0 and running at one cycle and minus one cycle respectively. Across 50 ms their values cancel on both sides, but at 50 ms both phases have fractional part 0.5 and both contribute -1. A window from 25 to 75 ms is marked exact and gives 0 at 50 ms because it only extrapolates the two sides of that interior knot.
- evidence: read
- severity: medium
- fix: src/types/trace.ts
- size: design
- cause: interior knots store one-sided limits only
- confidence: sure

## Distinct custom easings can be treated as the same bend and silently dropped
- where: src/engine/trace/trace-fit.ts:56 (bowsOver)
- scenario: On a 100 ms frozen keys ramp, use a custom quadratic ease on one voice and the same quadratic with a short smooth overshoot between 1 and 2 ms on another voice feeding the same sum channel. Both have the same sampled chord and bows, and the overshoot is outside the solver's reads and check. The second bow is discarded and the trace reports an exact quadratic sum through the overshoot even though project sees the extra motion.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite probe agreement treated as identity for opaque curves
- confidence: sure

## Planning rechecks a target predicate whose answer the voice already kept
- where: src/engine/trace/trace-plan.ts:31 (planOf)
- scenario: Cue a looping 100 ms keys ramp with target: subject => subject.enabled and probe a subject while enabled is true. Set enabled to false and trace from 25 to 125 ms. Project carries the reached record and still plays the ramp. Planning rechecks the predicate, skips the voice, and fits one supposedly exact line across the missing loop reset at 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: planning uses fresh target answers instead of the recorded reach
- confidence: sure

## Fade easing breakpoints can disappear from a run marked exact
- where: src/engine/trace/trace-plan.ts:137 (shapeOf)
- scenario: Fade a constant keys voice in over 100 ms with a CSS linear() curve that follows the identity except for a peak of 0.5 at phase 0.015 between identity stops at 0.01 and 0.02. Trace 0 to 100 with a 0.5 ms grid. The fade contributes only its start and end knots, all fit reads miss the peak, and the run claims an exact straight fade. Project at 1.5 ms would show the peak, as would sampling the requested grid.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-envelope.ts
- size: function
- cause: fade timing omits known easing breakpoints
- confidence: sure

## Epoch-based clocks cause real loop resets to be mistaken for endpoint rounding
- where: src/engine/trace/trace-plan.ts:86 (shapeOf)
- scenario: Sync with a Date.now()-based host clock around 1.8 trillion ms and cue a looping 100 ms keys ramp from 0 to 100. Trace from cue time through 101 ms later. The 1.8 ms endpoint slack discards the loop knot at 100 ms, and the trace reports an exact linear ramp through 100.5 ms even though project has already reset to about 0.5.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: line
- cause: endpoint tolerance scales with absolute clock origin
- confidence: sure

## A historical trace can reserve stagger for a voice that did not exist in its window
- where: src/engine/trace/trace.ts:75 (traceMix)
- scenario: With history enabled, take frames at 0 and 100 ms, then cue a keys voice at 100 ms whose stagger assigns successive delays from a counter. Trace 0 to 50 ms for a new subject. Historical projections never see the new voice, but planning walks the current voices and reserves the first stagger answer for that subject. The next subject actually met live gets the second delay even though the historical read never reached that voice.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: function
- cause: fallback traces still plan and reserve delays from the live voice list
- confidence: sure

## A retained trace permanently accumulates entries for subjects keyed by value
- where: src/engine/trace/trace.ts:37 (traceMix)
- scenario: Retain a trace for one valid window and use it to inspect successive string subject IDs, as supported by the subject store. Each ID keeps its plan and a map of all poses read for that ID. Closing an inspector or dropping the subject from the mix leaves the trace's entries retained, so inspecting more IDs grows memory for the lifetime of the trace even with a fixed grid and window.
- evidence: read
- severity: low
- fix:
- size: design
- cause: private strong subject caches have no eviction
- confidence: sure

## Files read
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace.ts

<!-- done: 8 findings, files read: 3 -->
