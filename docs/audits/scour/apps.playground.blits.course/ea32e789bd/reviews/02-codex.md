## Deleting a nested span can move a blend into a span that cannot play it
- where: apps/playground/src/blits/groupEdits.ts:92 (deleteGroup)
- scenario: Put two finite voices in a blended role in a together span, then nest that span in a queue span. Delete the inner span in the group editor. The deletion reassigns both voices directly to the queue span, where the blend cannot play. Moving the same blend there with joinGroup is refused. Deletion should also refuse the invalid move.
- evidence: read
- severity: medium
- size: function
- cause: missing blend validation after reparenting
- confidence: sure

## The group weight track misses a staggered child's first fade frame
- where: apps/playground/src/blits/course.ts:135 (weighing)
- scenario: Give an owner weight 0.75 and its only child a 100 ms stagger and a fade in. At the sampled 100 ms frame the child reads the owner but its own fade is still zero. The track plots 0 for the owner because the child's voice-wide start mark is at 0 ms. An unstaggered child gets the correct 0.75 at the equivalent opening frame.
- evidence: read
- severity: low
- size: design
- cause: a voice-wide start mark substitutes for a subject's first contributing read
- confidence: likely

## Fast forward rotations can trace as backward motion
- where: apps/playground/src/blits/course.ts:238 (advanceTurn)
- scenario: In the angle rule, loop the documented test patch `p => ({ turn: 360 * p })` with a 100 ms period and voice rate 4, values the patch and voice editors allow. The voice advances 240 degrees per course frame. The unwrap chooses a change of -120 degrees per frame, so the score's turn trace falls for a voice that continuously turns forward.
- evidence: read
- severity: low
- size: design
- cause: shortest-arc unwrapping assumes less than half a turn per frame
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/moves.ts
apps/playground/src/blits/staging.ts
apps/playground/src/blits/weight.ts

<!-- done: 3 findings, files read: 7 -->
