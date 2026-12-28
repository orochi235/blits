## Deleting a span can lift a blend into a span that cannot play it
- where: apps/playground/src/blits/groupEdits.ts:92 (deleteGroup)
- scenario: Nest a together span containing two blended keys voices under a sequential span. Delete the inner span. Both voices are promoted directly into the sequential span, where the blend is invalid. Joining the same blend directly to that span is refused. Deleting the inner span should also refuse the edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: line
- cause: promotion skips blend validation
- confidence: sure

## A fading child can revive stale owner weights on subjects it never targets
- where: apps/playground/src/blits/course.ts:149 (weighing)
- scenario: Give an owner weight 1 on column 0 and 0.25 on column 1. Let a short child targeting column 0 finish, then start a fading child targeting column 1 on a sampled frame. With lanes disabled, the owner retains its old record for column 0. The new child's start mark qualifies every subject for the group maximum, so the track spikes to 1 instead of showing the current 0.25.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: a voice-wide opening mark exempts stale subject records
- confidence: sure

## Resubmitting an unchanged level bound rebuilds a score with recorded moves
- where: apps/playground/src/blits/edit.ts:204 (tuneLevel)
- scenario: Record moves on a level with maximum 1, then submit `1` again in its maximum field. The move values stay the same, but their new array makes `withLevels` return a new composition. The app recompiles and replays to the playhead for an edit that changed no authored value.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: unchanged automation is copied before the identity comparison
- confidence: sure

## Recording early in a full level erases automation later in the score
- where: apps/playground/src/blits/moves.ts:55 (withTake)
- scenario: Record 256 moves in the second half of a score, then record a short drag in the first half. The two intervals do not overlap, but sorting and truncating the merged list removes existing moves from the end of the score. The recording UI promises that a drag replaces the interval it recorded across, so taking more samples than the remaining capacity should preserve the moves outside that interval.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/moves.ts
- size: function
- cause: the capacity limit truncates existing moves outside the take
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/moves.ts
apps/playground/src/blits/staging.ts
apps/playground/src/blits/weight.ts

<!-- done: 4 findings, files read: 7 -->
