## An exact grid trace drops a change at the final boundary
- where: src/engine/trace/trace-steps.ts:24 (stepRun)
- scenario: Trace 0 through 100 on a 100 ms grid while a linear keys voice is rising. The boundary list excludes 100, so the value at 0 is repeated at 100 even though projection at 100 reads the next cell. The run still claims exactness.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: line
- cause: endpoint treated as part of the preceding cell
- confidence: sure

## A grid transition makes an exact trace hold continuously changing values
- where: src/engine/trace/trace.ts:96 (traceMix)
- scenario: Start with a 100 ms mix grid, disable it at 150, and trace 0 through 300 over a rising keys voice. The exact step path holds the value at 150 through 300 although projection resumes continuous motion at 150. Turning a grid on partway likewise flattens the continuous prefix.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/trace/trace-steps.ts
- size: design
- cause: boundary list discards which spans are continuous
- confidence: sure

## A right-hand jump at the window start has no point to start its outgoing stretch
- where: src/engine/trace/trace.ts:142 (begin)
- scenario: Trace a 100 ms square wave with phase 0.5 and cycles -1 from its start through 25 ms. At the start the wave is -1, and immediately afterward it holds +1. The run keeps the initial -1 but omits the +1 at the same timestamp, so it interpolates a ramp between -1 and +1 while reporting exactness.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the start-time special case drops the right limit
- confidence: sure

## A custom easing can be reported as an exact line when all fit samples precede its rise
- where: src/engine/trace/trace-fit.ts:115 (fitBent)
- scenario: Ease a 1000 ms numeric keys segment with u => Math.max(0, 10 * (u - 0.9)). The three solve samples and the check all see zero. The edge probes still supply a bow because the curve approaches 1 at the right end, but its fitted coefficient is zero. The trace reports an exact flat stretch followed by an endpoint jump, missing the entire last 100 ms ramp.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: function
- cause: a finite interior fit certifies an opaque curve
- confidence: sure

## An explicit coarse trace grid can be refused because of the mix's unused fine grid
- where: src/engine/trace/trace.ts:42 (traceMix)
- scenario: On a mix with a 1 ms grid, ask for a 20-minute trace with an explicit 100 ms grid. The request needs 12,001 sample points, but trace construction first enumerates the mix grid and throws at a million boundaries. An explicit grid uses those boundaries only to decide that the shape cannot be certified.
- evidence: read
- severity: low
- fix: src/engine/time/grid.ts
- size: function
- cause: boundary enumeration also serves as grid presence detection
- confidence: sure

## Resuming from rest can make a curved segment trace as an exact line
- where: src/engine/trace/trace-plan.ts:128 (shapeOf)
- scenario: Pause a keys voice halfway through a cubic-eased segment, then ramp its rate from 0 to 1 over a short interval and trace from the ramp start through the rest of the segment with bends enabled. The segment began before the paused elapsed time, so timeAt returns Infinity for its left end. The planner emits a bend starting at Infinity and trace discards it. After the rate ramp ends, only the two straight-line probes remain, and the rest of the easing is represented as an exact line. The sine branch has the same issue when resuming mid-pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an unreachable past crossing is used as the lower bound of a currently active bend
- confidence: sure

## A voice rate write can make one trace read two versions of the mix
- where: src/engine/trace/trace.ts:79 (traceMix)
- scenario: Read one subject from a trace of a moving keys voice, set the voice handle's rate to 0, then read that subject and an identical fresh subject from the trace. The first subject can reuse the old poses and plan while the fresh subject sees the stopped voice. No sync, cue or touch has ended the trace's documented validity.
- evidence: read
- severity: medium
- fix: src/types/trace.ts, src/types/mix.ts
- size: design
- cause: cached reads track field changes but omit voice controls
- confidence: sure

## Files read

src/engine/trace/trace-envelope.ts
src/engine/trace/trace-fit.ts
src/engine/trace/trace-plan.ts
src/engine/trace/trace-steps.ts
src/engine/trace/trace-time.ts
src/engine/trace/trace.ts

<!-- done: 7 findings, files read: 6 -->
