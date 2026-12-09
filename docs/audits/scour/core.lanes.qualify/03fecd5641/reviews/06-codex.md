## A bounded fade at rest can wait forever for zero-weight subjects
- where: src/engine/lanes/off.ts:32 (markReach)
- scenario: Keep a numeric lane active on one channel. On a separate channel cue an unnamed bounded function voice that stays off lanes because its patch declares host reads. Probe a subject outside the bound while this voice is live, then call its handle's `fade({ at: 'rest' })` without a deadline and keep probing the subject. The subject has a voice record but never had positive weight, so it has no retained bound-read entry. The fade requalifies the voice, yet reach marking still treats it as able to change only subjects inside the bound or in that map. The lane-only probe can skip `contribution`, whose outside-bound path would mark this subject rested. The voice can stay fading even after every subject's contribution is at rest because the sync retirement check still counts the skipped record.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bounded reach optimization ignores fade-at-rest bookkeeping
- confidence: sure

## Incremental qualification admits array callbacks a full qualification puts off lanes
- where: src/engine/lanes/qualify.ts:377 (retouch)
- scenario: Cue keys on vector channel X and a one-subject function patch writing both X and vector channel Y. Probe so both channels qualify: the keys support the two-channel function on X. Now cue a one-subject function writing Y alone. Because Y is already laned, the incremental path seats this new voice in a crowd and reports it on lanes. A full qualification with the same three live voices gives the Y-only voice reason `calls`: crowd function patches do not supply the support that `keepCallsOff` requires on Y. This also closes Y and then X through the two-channel writer. The same live voices should give the same lane decisions regardless of cue batching.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fast join equates an existing lane with support from another writer
- confidence: sure

## An unbounded off-lane voice prevents cleanup of bounded voices' collected records
- where: src/engine/lanes/off.ts:68 (rebuildBounds)
- scenario: Keep one channel laned, a long-lived unnamed bounded off-lane voice on another channel, and an unnamed unbounded off-lane voice active. Over successive frames, probe temporary object subjects inside the bound and let the objects go so their weakly held slots can be reused. The bounded voice records each nonzero read in its strong `Bound.reads` map. The unbounded voice sets `offWide`, so every bound rebuild returns before pruning records for collected subjects or reused slots. The map retains records from arbitrarily many former subjects as long as both voices live, even when the number of live subjects stays small.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: all-subject reach short-circuits dead-record cleanup
- confidence: sure

## A nested probe can discard bound marks when it grows the subject table
- where: src/engine/lanes/off.ts:61 (rebuildBounds)
- scenario: Keep a numeric lane active and an off-lane voice confined by a finder. Fill the subject slots and start a new frame. While marking bounds for a probe of an already numbered subject that the finder includes, let the finder probe one previously unseen subject before returning its indices. Linking the nested subject grows the lane tables and replaces `lanes.off`. The outer rebuild then writes the returned index's bit into the old array and stamps the marks current. A lane-ready probe of the included subject can consequently skip the bounded voice and omit its contribution.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reach bitmap captured across a finder callback
- confidence: sure

## A bound added after qualification can leave a stale weight when its voice leaves lanes
- where: src/engine/lanes/qualify.ts:552 (leave)
- scenario: Cue a fitting keys voice on X weighted by `mix.around(ball)` before calling `plot` or `place`, and probe so it gets a lane. Then call `plot` for the first time. This attaches a bound with an empty read map to the existing lane, and a later frame's lane probe inside the ball reports a positive weight. Move the ball away and cue an unfit writer of X naming a different subject, while an unrelated channel stays laned. The first voice loses its lane, and `leave` saves the positive last-probed weight without adding that record to the new bound's read map. The next probe outside the ball can read only the remaining lane, leaving the handle's `weightOf` positive after the subject was probed outside the bound.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: line
- cause: late confinement enables read tracking for an already laned voice
- confidence: likely

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 5 findings, files read: 2 -->
