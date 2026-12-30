## Repeated projections between syncs retain an unbounded list of weak references
- where: src/engine/history/tape/outstanding.ts:26 (outstand)
- scenario: An editor previews several candidate times while playback stays paused, repeatedly calling `project(t)` and discarding each result without syncing or cueing. Every call permanently adds a WeakRef wrapper to the current batch even after its projection is collected, and the next subject drop scans the whole batch. The registry should release dead entries while the transport remains on that frame.
- evidence: read
- severity: medium
- size: function
- cause: append-only weak-reference registry
- confidence: sure

## Dropping a subject changes existing projections of mixes that use its spatial weight
- where: src/engine/history/tape/project.ts:241 (settle)
- scenario: Put two mixes on one transport. Plot a subject at the center of a ball in mix A, and use `A.around(ball)` as the weight of a voice in mix B. Make a transport projection at the current time, then drop the subject from A before asking for B's pose. Settlement caches only A's pose. B's copy reads A's shared position table through `reading.copies`, where the drop has removed the subject, so B loses a contribution it would have shown before the drop.
- evidence: read
- severity: medium
- size: design
- cause: settlement ignores cross-mix spatial dependencies
- confidence: sure

## Assessment counts a losing voice on a role's last-value channel
- where: src/engine/history/tape/doubt.ts:82 (doubts)
- scenario: Two voices in one role write the same stock `last` channel. The later voice has constant weight 1, while the earlier voice uses an unrecorded input signal giving a positive fractional weight. The later voice wins even if the earlier input changes to any allowed weight, and its weight alone passes the band. Assessment nevertheless marks the channel held because it counts the earlier voice's unused value.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/role.ts
- size: design
- cause: assessment does not track the selected role member
- confidence: sure

## Drop settlement can replace a successful projection probe with an error from a second read
- where: src/engine/history/tape/project.ts:253 (settle)
- scenario: Cue a voice with a stateful weight signal that uses the documented `setting.keep` storage. Have its first evaluation produce a valid weight and its second evaluation throw. Project the current frame before probing a new subject, then drop that subject. Settlement's probe succeeds, but its subsequent assessment folds again and calls the signal again. The shared catch discards the successful pose and caches the second read's error as the answer to the first probe.
- evidence: read
- severity: low
- size: function
- cause: settlement samples twice and shares one error result
- confidence: sure

## A history-free read back silently uses a moved spatial ball
- where: src/engine/history/tape/standing.ts:19 (unfit)
- scenario: Plot a subject, then cue a voice writing a sum channel with `mix.around(ball)` as its weight. Probe a frame with the ball centered on the subject. Move the ball by writing its coordinates in place, as the spatial signal supports, and sync again. Project the earlier time with no history. The check accepts the voice because `around` has no input flag and the sum channel has a rest. The projection uses the ball's new center and loses the earlier contribution. It should refuse the read because the clock cannot recover the ball.
- evidence: read
- severity: medium
- size: function
- cause: history-free eligibility overlooks mutable spatial input
- confidence: sure

## Files read

src/engine/history/tape/doubt.ts
src/engine/history/tape/outstanding.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 5 findings, files read: 4 -->
