## Timing reports passes for a subject selection that reaches nobody
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms voice for subject 0 and ask for timing with subjects [1], or pass an empty subjects array. delaysOf returns an empty array, but take still computes the voice's full interval and sets plays and elapsed from it. The documented selection has no subject contributing any passes, so plays should be empty.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Empty selection shares the unspecified-selection fallback.
- confidence: sure

## Timing reports an unreachable staggered pass as showing on a stopped mix
- where: src/engine/marks/timing.ts:258 (work)
- scenario: Start a voice whose only named subject has a 100 ms stagger, sync at its start, then set the mix rate to zero before those 100 ms have elapsed. Timing finds a positive-length interval on the mix clock and reports state 'shows' with both timestamps Infinity. The voice has a reachable start but this subject has no showing passes while the mix remains stopped, so state should be 'never' and shows should be undefined.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Showing is decided before checking whether the mix clock can reach the interval.
- confidence: sure

## Timing dates future passes using the pace from before a transport reversal
- where: src/engine/marks/timing.ts:260 (work)
- scenario: With history and a voice playing a 400 ms pass from time 0, sync to 200 then set the mix rate to -1 and ask for timing. The transport now drives backward from 200 and cannot reach 400 at that rate, but timing converts the predicted endpoint with hostOf, which dates it from the forward pace log. Marks uses stampOf to account for the drive. Timing's host interval should also reflect the clock currently in force.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Timing converts course intervals with a pace-only inverse.
- confidence: likely

## Timing keeps an arc enter's stop after a scheduled fade will release it
- where: src/engine/marks/timing.ts:88 (work)
- scenario: Cue an arc with a 100 ms enter using a 300 ms patch, no active part, and a 300 ms hold. Schedule the arc to fade at 50 ms over 300 ms and ask for the enter's timing before the fade begins. Timing builds its course with the enter's stop at 100 ms, so plays has no finite end. The fade begins during the enter and releases that stop before it is reached, so the enter can finish its 300 ms pass. Its custom marks already account for the scheduled release.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: The timing course uses the current arc stop for the entire future.
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 4 findings, files read: 2 -->
