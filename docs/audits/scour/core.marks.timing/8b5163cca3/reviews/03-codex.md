## Timing loses the write time of a child's clock when its owner revisits the same reading
- where: src/engine/marks/course.ts:216 (writtenAt)
- scenario: Keep a child looping while its owner moves forward, then back, then forward again. Change the child's rate or seek it on the second forward traversal and advance one frame before calling timing. Once the just-written special case no longer applies, timing dates the change at the first traversal of that owner reading. It can report the new clock's pass or stagger window in host time before the write.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: reconstructs a first crossing despite stored Stint.since
- confidence: sure

## A same-boundary child write erases the previous clock from the timing course
- where: src/engine/marks/course.ts:162 (courseOf)
- scenario: Run a looping child under an owner, change the child's clock at an owner reading, rewind the owner and change the child again at the same owner reading. Query timing after the second write. The backwards nextBelow walk discards the first stint at that boundary even for host intervals before the second write, so earlier pass and subject ranges are recomputed using the wrong clock.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: design
- cause: future applicability walk used for elapsed host-time history
- confidence: sure

## A sibling-relative fade is omitted while its owner is ramping toward reverse
- where: src/engine/marks/timing.ts:431 (outOf)
- scenario: Cue a child with an out anchored to a later named sibling, advance the owner, and ramp it to reverse before it reaches the sibling's start. Timing misses the turn-dependent fade endpoint. The sibling-relative expected-failure case in test/timing.test.ts compares the projected endpoint with the last visible frame.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: turn fallback only handles numeric anchor targets
- confidence: sure

## A plateau crossing uses the owner's current direction even on a stage moving the other way
- where: src/engine/marks/course.ts:107 (reachChild)
- scenario: Use the plateau remap from test/engine/time/owner.test.ts, where owner elapsed 100 through 300 maps to child time 100. With an outer owner running backward, its inner owner can have local rate +1 while its stage moves backward. A child edge at local time 100 is reached as the inner clock falls to 300, but timing inverts it at 100, the forward edge. A retained child's projected pass boundary is then displaced by 200 mix ms at unit speed.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: line
- cause: remap inversion uses owner.backs instead of the stage's composed direction
- confidence: sure

## A later owner ramp changes the reported exit rate of a completed child
- where: src/engine/marks/course.ts:402 (paceAt)
- scenario: Let a child finish while its owner runs at rate 1 and keep the owner alive with a looping sibling. Then set the owner's rate to 2 and start a ramp to 3. Timing the completed child asks for the pace at its exit and finds the historical straight stage, but substitutes the owner's current ramp because that past time is before the new ramp's end. It reports rate 2 and an undefined pass instead of rate 1 and the child's finite pass length.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: current ramp overrides the historical stage's clock
- confidence: sure

## A completed voice's timing uses the mix's current rate instead of its exit rate
- where: src/engine/marks/course.ts:396 (paceAt)
- scenario: Keep a mix active with a looping voice, let a 400 ms voice finish while the mix runs at 1, then set the mix rate to 2 and query the finished voice. The result reports a 200 ms pass even though its measured pass lasted 400 host ms. Timing deliberately evaluates a completed voice at its exit, but the transport factor always comes from the current clock.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts, src/engine/time/transport/pace.ts
- size: function
- cause: exit-time pace uses the live transport rate
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 6 findings, files read: 2 -->
