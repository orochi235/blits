## A nested owner stops showing its children at the beginning of a reverse plateau
- where: src/engine/marks/course.ts:241 (pastStart)
- scenario: Use the plateau curve from test/timing.test.ts that holds child time at 100 while owner elapsed runs from 100 to 300. Start an inner owner at 100 and give it a long cue. After the outer owner runs forward past the plateau, reverse it. The inner owner and its cue still have readable time throughout the plateau because the outer owner's reading equals the inner start. Timing ends their running interval when the reverse traversal enters at owner elapsed 300, although it should end when the traversal leaves at elapsed 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inverse uses the arrival edge for an inclusive lower bound on a descending clock
- confidence: sure

## Timing keeps a child's written clock after its owner backs off a plateau
- where: src/engine/marks/course.ts:178 (courseOf)
- scenario: Use the same remap plateau at child time 100. While the owner moves forward on the plateau, seek a long child with `state: 'keep'`, then let the owner pass the plateau and reverse back onto it. The seek's clock still applies at local 100 under `inForce`. With a steady reverse rate, timing cuts at reverse entry and samples one millisecond into the unbounded remaining interval, still on the plateau. It assigns the seek clock even after the owner drops below 100. A seek to elapsed 60 makes the projected backward exit occur 60 local milliseconds below the plateau instead of where the original clock reaches zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stint cuts use reverse arrival instead of departure from the inclusive boundary
- confidence: sure

## Writing the same backward rate changes the hypothetical loop timing
- where: src/engine/marks/timing.ts:313 (clockFor)
- scenario: Cue a 400 ms voice with rate -1 and one pass, sync into that pass, and ask for timing with two passes. It gives an 800 ms stretch. Assign `h.rate = -1` while the voice is live and ask again. The handle leaves the clock unchanged but sets `written`, so timing stops shifting the starting elapsed by 400 ms and reports only 400 ms. Both reads should account for the two-pass backward start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the written flag treats a no-op rate assignment as a change to the initial clock
- confidence: sure

## A fade scheduled after a frozen last pass is counted as part of the passes shown
- where: src/engine/marks/timing.ts:149 (work)
- scenario: Cue a 400 ms voice with `freeze: 'after'` and an anchored out at 600 with a 200 ms fade. Timing skips the natural exit because of the freeze, then treats the fade at 600 as a fade begun during the passes because it precedes the infinite exit. It extends `shows.to` to 800. The public timing contract excludes fades that follow the last pass, so `shows.to` should remain 400.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade classification compares with retirement instead of the end of the passes
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts
<!-- done: 4 findings, files read: 2 -->
