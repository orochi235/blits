## Deleting an inner span can disable a working blend
- where: apps/playground/src/blits/groupEdits.ts:92 (deleteGroup)
- scenario: Nest a span ordered together inside a sequential span and put a working blend inside the inner span. Delete the inner span. Its blend members are promoted to the sequential span, where the engine refuses to cue the blend. The edit should be refused, as it is when moving the blend directly into that same span.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: promotion bypasses blend validation
- confidence: sure

## A fading child can revive a stale group weight on subjects it does not target
- where: apps/playground/src/blits/course.ts:148 (weighing)
- scenario: An owner weighs 1 on the left dot and 0.25 on the right. A finite child targeting only the left ends. Later, on a sampled frame, a child targeting only the right starts a fade-in. Its start mark exempts both dots from the stale-record check, so the chart reports the old 1 from the left instead of the current 0.25 from the right.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: voice-wide mark substitutes for a subject-specific read
- confidence: sure

## Group tracks miss the opening of a subject's staggered fade
- where: apps/playground/src/blits/course.ts:134 (weighing)
- scenario: With lanes disabled, an owner weighing 0.75 has one child with a 100 ms fade-in and a stagger of one frame for every dot. At a sample one frame into playback, the child first reads the dots and records the owner's 0.75 while its own fade still weighs 0. The group track shows 0 because the child's voice-wide start mark was at time 0.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: voice start time ignores per-subject fade origins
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
