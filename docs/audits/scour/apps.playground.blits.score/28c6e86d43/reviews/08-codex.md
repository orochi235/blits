## The score discards a fitted voice's seek even when playback retains it
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Place a 400 ms one-pass voice with seek 200 and a hit at 300 in a span. The cue forwards the seek and the engine fit retains the child's initial elapsed time. The score draws a full pass with the hit 300 ms after placement instead of drawing the remaining 200 ms and showing the hit 100 ms after placement. When the engine supplies its end mark, the score shows the discrepancy as a cut through a full pass.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/test/score-placed.test.ts
- size: function
- cause: fitted placement conflated with resetting the playhead
- confidence: sure

## A reverse group header draws its extent from the closing cue mark
- where: apps/playground/src/blits/scoreHeaders.ts:33 (headerOf)
- scenario: Start an outer owner at 100 ms with rate -1 and seek 600, and give it an inner owner at local 200 with a finite child already playing during the rewind. The inner owner's nominal start mark is at score 500, but its children can play from score 100. The header computes an entry of 100 separately, while HeaderLane draws from start and shows no group extent during those first 400 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: header bar uses the anchor mark as the chronological entry
- confidence: sure

## An unresolved group anchor displays an open-ended group bar
- where: apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)
- scenario: Make a span wait for an anchor named cue and omit that cue, as in the waiting group test. The compiled group has no placed start. Its children wait and its hits and budget are suppressed, but the header substitutes the authored start and an infinite end, which HeaderLane draws as an active group across the rest of the score.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: pending groups reuse uncompiled extent defaults
- confidence: sure

## A reverse owner's staggered child loses the spread between subject entries
- where: apps/playground/src/blits/clip.ts:26 (spreadOf)
- scenario: Give a rate -1 owner seek 700 at score 0 and a child at owner time 100 with one 400 ms pass and stagger delays 0 and 100. The child clock starts the score at 600, so the delayed subject enters its pass at score 100 and the undelayed subject at 200. The score shows no spread because it computes both entries as immediate from an assumed initial reading of 400, then places the clip at 100 without updating the spread.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: spread calculated from a synthetic cue before reverse owner placement
- confidence: sure

## A shortened fade on a reverse-owned clip is drawn at its full authored length
- where: apps/playground/src/blits/clip.ts:267 (placeFrom)
- scenario: Give a reverse owner rate -1 and seek 800 at score 0, and a one-pass child at local 100 with a 200 ms fade out and a local end anchor at 0. The child's cue mark is at score 700 and its requested end is at 800. Placement clamps the fade to start at 700 and run for 100 ms. The reverse branch returns before applying the actual end and the clip extends to 900.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse placement bypasses end and fade reconciliation
- confidence: sure

## A child of two reverse groups can be drawn before either group starts
- where: apps/playground/src/blits/clip.ts:252 (placeFrom)
- scenario: Start a rate -1 outer owner at score 500 with seek 600. Give it an inner rate -1 owner at local 100 with seek 700 and a one-pass 400 ms child at local 0. At score 500 the inner clock starts reading 200. The score inverts the clocks to a nominal child start of 300 and draws the first 200 ms of its pass before the outer owner has begun. The owner clock cannot supply any readings to its children before score 500.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: ancestor entry clipping is gated on the net owner rate being negative
- confidence: sure

## An inner group's fade disappears when an outer group ends during it
- where: apps/playground/src/blits/scoreHeaders.ts:48 (headerOf)
- scenario: Give an inner owner a 400 ms fade ending at score 1000 and an outer owner an instant end at 800. Between 600 and 800 the inner owner is fading, but the header replaces the inner end and removes the inner fade because the outer fade length is zero. The resulting bar stays full height until 800.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: ancestor cut overwrites the subgroup's existing envelope
- confidence: sure

## A seek lead delays the score's fade in even though the engine fades from the cue
- where: apps/playground/src/blits/clip.ts:155 (clipOf)
- scenario: Set a forward keys voice to start at score 1000 with seek -300 and a 200 ms fade in. Blits finishes the fade at score 1200 and the first visible frame at 1300 already has full weight. The score carries the whole fade length into the body starting at 1300 and draws a climb through 1500.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: fade geometry starts at body entry instead of cue
- confidence: sure

## A nonperiodic function's clip ignores the lead from a negative seek
- where: apps/playground/src/blits/clip.ts:84 (playOf)
- scenario: In the patch editor set a function patch's period to 0, then set the voice's seek to -300 and leave rate at 1 with no freeze. Its output is hidden for the first 300 ms, but the period-zero return omits the lead and draws an active bar from the cue.
- evidence: read
- severity: low
- fix:
- size: function
- cause: period-zero shortcut skips entry calculation
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 9 findings, files read: 5 -->
