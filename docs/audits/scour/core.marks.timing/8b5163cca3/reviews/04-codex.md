## A reversing remap closes a nested owner's window at the first edge of a plateau
- where: src/engine/marks/course.ts:241 (pastStart)
- scenario: Use the remap plateau at child time 100 from test/timing.test.ts, with a nested owner starting at 100 and a child still playing under it. Run the outer clock backward from above the plateau. The nested owner remains at its start throughout the plateau, but pastStart ends its running span on entry at outer elapsed 300 instead of on departure at 100. timing can cut the descendant's shows early.
- evidence: read
- severity: medium
- size: function
- cause: first-arrival inverse used for an inclusive closing boundary
- confidence: sure

## Stated pass windows lose the return leg after a natural exit
- where: src/engine/marks/timing.ts:177 (work, visit)
- scenario: Run a top-level 100 ms patch to elapsed 80, then ramp from +1 to -1 over 200 ms and ask timing before the patch exits. Its elapsed peaks at 130 and then traverses the whole pass backward. The first exit at elapsed 100 clips both plays and each subject's to, although those describe all passes of the clock and Stretch explicitly allows a gap from a reversal. The natural exit should cut shows only.
- evidence: read
- severity: medium
- size: function
- cause: shared exit clamp for raw and visible pass bounds
- confidence: sure

## Owned clock edits revert too early when the owner reverses across a plateau
- where: src/engine/marks/course.ts:178 (courseOf)
- scenario: Use the plateau at child time 100 from test/timing.test.ts. Write a child's rate while its forward-running owner reads 100, then reverse the owner above the plateau. On the return, the stint should remain in force while local time still equals 100, as inForce requires local time at or above its lower bound. The course splits only at plateau entry and samples the long interval afterward below 100, selecting the old rate throughout the plateau.
- evidence: read
- severity: medium
- size: function
- cause: stint cuts omit departure from an inclusive plateau
- confidence: sure

## Timing with a loop override can erase an explicit fade
- where: src/engine/marks/timing.ts:491 (cutAt)
- scenario: Play a 100 ms patch, schedule its fade at 80 for 100 ms, sync through 100 while it fades and then through 180. move records passed when the patch crosses 100 during the authored fade. Asking timing with loop 2 sets ran from passed, drops the recorded fade and retirement, and can report shows through 200 when an explicit fade at 80 still ends it at 180. The predicate also applies to ancestors whose pass counts the override never changes.
- evidence: read
- severity: medium
- size: function
- cause: passed flag conflates natural retirement with completing passes during another exit
- confidence: sure

## Timing retains unbounded stagger reservations for subjects that never play
- where: src/engine/marks/timing.ts:268 (delaysOf)
- scenario: On a mix without history, use timing on a long-lived staggered voice to inspect batches of string subject IDs from a changing list without probing those subjects. Even after the first frame, the trace mode passed to delayAhead falls through to a strong Store per voice. Each new ID adds an entry with no expiry until that subject meets or leaves the voice. Query-only subjects can accumulate for the voice's lifetime.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: design
- cause: read-ahead reservation cache retains query-only primitive keys
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
