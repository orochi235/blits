## A projection can rewrite the recorded start of a sleeping cue
- where: src/engine/history/tape/copy.ts:46 (copyAhead)
- scenario: With history enabled, cue a voice while the mix sleeps, then project past its wake before the real sync. The projected move wakes the copied voice and writes its projected start into `first.start` and `first.anchorNow`. The live voice's `first` points at the same recorded controls, so the projection changes the cue history even though the live clock never moved.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: shared mutable initial controls
- confidence: sure

## A nested projection of the same tape can spin forever
- where: src/engine/history/tape/ahead.ts:41 (playAhead)
- scenario: After a seek back, use a reduction callback that conditionally asks the same mix for a projection beyond the next taped call. If an outer projection's replay invokes that callback while moving to a recorded frame, the nested projection finds a due entry. Replay returns immediately because that tape is already being walked, leaving the same entry due. The nested loop keeps trying without advancing the tape and the outer replay cannot resume.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay loop assumes the due entry always advances
- confidence: sure

## Read-ahead stages lose a role's switch state when they hand off the chain head
- where: src/engine/history/tape/copy.ts:194 (handOn)
- scenario: Put a stateful voice first in a subject's chain and have its role write a channel with no rest. The role crosses the on threshold at one projected mark, then its weight is between the on and off thresholds at the target. Handing the first record to the next stage clears its `roles` map, which is also the previous stage's chain-head map that `rolesAhead` reads. The channel switches off even though the role crossed the on threshold and never crossed the off threshold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handoff erases the source of role hysteresis
- confidence: sure

## A subject fade made after a frame was read appears in that historical frame
- where: src/engine/history/tape/project.ts:210 (copyBack)
- scenario: Probe a subject on a frame where it contributes, fade only that subject with `over: 0` after the probe, then sync again and project the earlier frame by number. The copy retains the subject's removal since it has the same sequence number, so the projected pose omits the contribution the frame showed. The strict frame cut excludes after-read whole-voice fades but never reaches the per-subject fade restoration.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/subject/subject.ts
- size: design
- cause: per-subject fades retain frame numbers without before-read status
- confidence: sure

## Paused frames replay the last input at their shared mix time
- where: src/engine/history/tape/project.ts:270 (recall)
- scenario: With history inputs enabled, hold the transport at rate 0, change a recorded input weight between two syncs, and probe the same subject on each. Afterward, projecting the first frame by number applies the second frame's weight. The history recorder replaces the earlier entry at the same mix time and the projection's weight lookup ignores the requested frame sequence.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/fold/weigh.ts
- size: design
- cause: input history and lookup collapse distinct frames by timestamp
- confidence: sure

## Assessment marks a channel held even when its switch rejected the voice
- where: src/engine/history/tape/doubt.ts:34 (doubts)
- scenario: A voice writes a last-value channel with no rest and uses an input-driven weight of 0.2 under thresholds of 0.6 on and 0.4 off. Its known delta and positive weight cause assessment to mark the channel held even though the fold rejected the contribution and the projected channel took nothing from it.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: assessment infers participation before the fold's channel gate
- confidence: sure

## History-free read back accepts a voice driven by external input
- where: src/engine/history/tape/standing.ts:19 (unfit)
- scenario: Cue a stateless patch that declares and reads a host field, then probe it with one field value and change the value before projecting back, without history. The read is accepted and uses the new host value. History-free reads promise to reject voices whose earlier output cannot be derived from their clock and cue alone. A stateless input weight on a channel with a rest has the same gap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clock-only eligibility omits declared outside inputs
- confidence: sure

## A numbered frame changes its answer when the next sync makes it historical
- where: src/engine/history/tape/project.ts:46 (projectAll)
- scenario: Probe a frame, then fade a whole voice immediately with `over: 0` and project that frame by its sequence number before the next sync. The projection copies the live done state and omits the voice that was shown. Project the same frame number after the next sync and the strict historical cut restores the voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the current numbered frame bypasses the strict historical cut
- confidence: sure

## Historical projections use stale reduced-motion settings
- where: src/engine/history/tape/copy.ts:88 (mirror)
- scenario: Change the value returned by a mix's `reduce` callback after a sync, then project an earlier frame that was halfway through a fade-in. The copy uses the last sync's cached reduction setting, so the fade remains partial even though the callback now calls for reduced motion. The documented projection behavior is to read reduced motion as it answers now.
- evidence: read
- severity: low
- fix:
- size: line
- cause: projection copies the cached policy instead of evaluating the option
- confidence: sure

## A replayed anchor cannot see a voice that had already ended
- where: src/engine/history/tape/copy.ts:73 (copyVoices)
- scenario: Put two mixes on a taped transport. Let a named voice on one mix finish, then cue a voice on the other mix anchored after the first voice's end on their shared score. Seek back to a frame between the end and the cue, then project ahead across the cue. The real replay can resolve the end from the retained gone voice. The projection's source mix has only copies of active voices, so the new anchored voice stays pending.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: projection omits the departed marks its anchors query
- confidence: sure

## A mix dropped before a frame was read reappears in the frame's projection
- where: src/engine/history/tape/project.ts:81 (projectAll)
- scenario: Sync a transport, drop one mix before any probe in that frame, and sync again. Project the drop frame by number and ask for the removed mix with `of`. The strict cut treats the same-frame drop as after the read, so the projection returns the mix even though it had already left when the frame was read.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: drop records omit before-read status
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 11 findings, files read: 5 -->
