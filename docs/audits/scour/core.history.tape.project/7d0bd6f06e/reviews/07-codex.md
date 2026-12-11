## Read ahead uses a frame ID as the last sample time of an owner weight
- where: src/engine/history/tape/copy.ts:239 (carry)
- scenario: Give an owner a weight signal that scales with setting.dt and probe its child at mix time 0. Project far enough ahead that the previous probe's internal frame ID lies between 0 and the requested time. The copied owner advances its last sample time to that frame ID, so its signal receives a shorter gap than the same next live probe.
- evidence: read
- severity: medium
- size: line
- cause: owner records store a frame ID in probed and the actual time in stepped
- confidence: sure

## Assess reports a projected resting fade as exact even when an intervening read could end it
- where: src/engine/history/tape/doubt.ts:91 (doubtOf)
- scenario: Fade a stateless voice with fade({ at: 'rest' }). Its patch contributes at the current time and at 200 ms, but returns the channel's rest at 100 ms. When 100 ms is not a known stop, project(200) still shows the voice and assess says exact. A live probe at 100 ms would settle the fade and leave no contribution at 200 ms. The repository's resting-fade decision calls for held in this case.
- evidence: read
- severity: medium
- size: function
- cause: uncertainty from an unobserved resting frame is omitted
- confidence: sure

## A historyless read back loses a subject fade that has since finished
- where: src/engine/history/tape/standing.ts:59 (copyStanding)
- scenario: On a mix without history, cue a constant voice on a channel with a rest and fade one subject over 100 ms at time 100. Sync past 200 while the voice continues playing for other subjects, then project to 150. The read is accepted because the last host change was at 100. The subject is eligible at 150, but the finished fade has been removed from parts, so the copy gives it full weight instead of half.
- evidence: read
- severity: medium
- size: function
- cause: the copy retains completed partings without restoring their ramps at the requested time
- confidence: sure

## Projecting the current frame runs a kept-state sampler twice
- where: src/engine/history/tape/copy.ts:236 (carry)
- scenario: Cue a patch whose sampler returns x from a counter incremented through setting.keep. Sync and probe once to get x = 1. Another live probe in that frame reuses the same delta. project(mix.now).probe(subject) copies the counter at 1 but clears the sampled delta and probe timestamp, so it runs the sampler and returns x = 2.
- evidence: read
- severity: medium
- size: function
- cause: a current-frame copy carries sampler state without its cached sample
- confidence: sure

## Read ahead reuses the first recorded stagger after multiple drops
- where: src/engine/history/tape/copy.ts:159 (Link.delay)
- scenario: With a tape, use a long-running voice with a function weight and a stagger callback that gives different delays on successive meetings of the same subject. Drop and re-probe the subject twice, with an announced stop between drops for the projection to read. Seek to before both drops and project past both. At each fresh meeting a projection copy asks the unchanged live stagger journal for its next answer. Both meetings after a drop get the first post-drop delay, so the final voice phase differs from live replay, which consumes the two answers in order.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: projection copies have no independent per-subject position in the stagger journal
- confidence: likely

## Read ahead loses retired cue marks needed by a replayed anchor
- where: src/engine/history/tape/copy.ts:33 (copyAhead)
- scenario: On a taped mix, let a named lead voice finish and sync one more frame. Later cue a voice with anchor.start set to { any: [{ after: 'lead', by: 150 }] }. Seek to the frame after the lead finished and project past the intended start of the follower. The live replay can answer the anchor from the retained, retired lead. The projection omits it from both its voice list and its departure index. The unresolved any anchor sends the copied follower back to an infinite start, so it never contributes.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: design
- cause: read-ahead copies omit the retained marks of voices that already left
- confidence: sure

## Read-ahead stops do not update the pose used by a later from-current voice
- where: src/engine/history/tape/project.ts:193 (projectAll)
- scenario: Cue a moving x voice with a function weight, announce a mark at 100, and cue a from-current keys voice starting at 200. Probe at 0 and project to the keys voice's start. The 100 ms stop folds the updated pose but never saves it, so the keys voice uses the live sample at 0 as its base. Playing the same stops live with probes at 100 and 200 starts the keys voice from the sample at 100.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: intermediate folds discard their output and later copies still read the live pose store
- confidence: sure

## A historyless read back uses the current position of a movable weight ball
- where: src/engine/history/tape/standing.ts:20 (unfit)
- scenario: Plot a subject and cue a constant x patch weighted by mix.around(ball), on a channel with a rest. Probe while the ball is centered on the subject, then move the ball out of range by changing its x field as the public API documents. After syncing, project to the earlier probe time. The read passes the historyless eligibility check and uses the moved ball, returning rest instead of refusing a time whose weight cannot be recovered.
- evidence: read
- severity: medium
- size: function
- cause: the historyless eligibility check treats spatial weights as clock-driven on channels with a rest
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 8 findings, files read: 5 -->
