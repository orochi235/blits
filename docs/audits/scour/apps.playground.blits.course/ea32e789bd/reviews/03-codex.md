## Deleting a nested span can make its blend unplayable
- where: apps/playground/src/blits/groupEdits.ts:92 (deleteGroup)
- scenario: An outer span uses queue order and holds an inner span whose order is together. Two voices form a blend inside the inner span. Delete that inner span in the group panel. Both voices move into the outer span, which cannot cue a blend as queued children. The edit should be refused or preserve a playable blend, as joinGroup does for the same destination.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: promoted voices bypass blend validation
- confidence: sure

## Recording across a loop silently drops slider moves at the start of the new lap
- where: apps/playground/src/blits/moves.ts:34 (createTake)
- scenario: With recording and looping on, start dragging a level near the end of the score and keep dragging across the loop point. The live level changes during the new lap, but every sample below the previous lap's last time is discarded. On replay the level at the start of the score never follows the movements just recorded there.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useTakes.ts, apps/playground/src/blits/edit.ts
- size: design
- cause: a drag is represented as one monotonically increasing interval
- confidence: sure

## One child's opening reuses stale group weights for subjects it never targets
- where: apps/playground/src/blits/course.ts:149 (weighing)
- scenario: A group weights column 0 at 1 and column 1 at 0.25. A short child targeting column 0 ends. A second child targeting only column 1 starts on the 400 ms frame with a fade-in. On that sampled frame the opening exception admits the old column 0 group record even though the new child never targets column 0. The group track spikes to 1 instead of showing at most 0.25.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: voice-wide start mark used as a per-subject read
- confidence: sure

## A staggered child's zero-weight opening hides its group's current weight
- where: apps/playground/src/blits/course.ts:149 (weighing)
- scenario: Set a group's weight to 0.75 and give its only child a 100 ms fade-in and a stagger expression returning 100 ms for every subject. On the 100 ms frame the child first weighs its owner and has weight 0 because its fade just started. The voice's start mark was at 0, so the track reports 0 for the group even though the pull recorded 0.75 for it.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: design
- cause: positive child weight treated as proof of a current owner read
- confidence: sure

## A full level recording silently ignores a later take
- where: apps/playground/src/blits/moves.ts:57 (withTake)
- scenario: Record 256 distinct samples early in the score, then record another slider drag later. The merge sorts the new moves after all 256 existing moves and discards the entire take. The transport releases the slider as if the drag was saved. The later edit should take effect or be explicitly refused.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts, apps/playground/src/app/App.tsx
- size: design
- cause: time-order truncation gives older moves priority over the entire new take
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/moves.ts
apps/playground/src/blits/staging.ts
apps/playground/src/blits/weight.ts

<!-- done: 5 findings, files read: 7 -->
