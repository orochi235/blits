## A shorter right-edge stop disappears when an added loop changes the first subject
- where: apps/playground/src/blits/clip.ts:193 (stopsOf)
- scenario: Use a two-column dot stage, a group at rate -1 with seek 600, and a child at start 100, rate -1, seek 550, with a 100 ms period and stagger `s => s.col ? 75 : -75`. The child's clock runs forward from 50 at group entry. At one loop, only the second subject plays, from score ms 25 to 125, so the clip has 1 pass. At two loops, the first subject is already playing at group entry and ends at score ms 75, so the clip has 0.75 passes. The stop builder rejects 0.75 because it comes after 1 in loop order, leaving the right-edge editor unable to select that valid length.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: assumes first-subject clip length increases with loop count
- confidence: likely

## The stagger strip includes subjects that start after the clip is cut
- where: apps/playground/src/blits/clip.ts:330 (clipOf)
- scenario: Cue a 1000 ms voice at score ms 0 with stagger delays of 0 and 500 ms on two columns and anchor its end at 300 ms. The second column never starts showing. Timing still reports its uncut pass, and the score draws a 500 ms stagger strip alongside the bar that ends at 300 ms. Only the first column enters, so there should be no stagger strip.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: spread uses uncut subject intervals
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 2 findings, files read: 5 -->
