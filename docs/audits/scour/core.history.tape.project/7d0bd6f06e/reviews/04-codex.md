## Assessment reads unroled channel bands at the wrong index
- where: src/engine/history/tape/doubt.ts:37 (doubts)
- scenario: Give a kit numeric channel x followed by a rest-less channel label, and cue a voice that writes only label with a positive input-dependent weight below the on threshold. The fold stores the off band at index 0 in that voice's one-entry band array. Assessment looks at index 1, so it reports label as held although the fold skipped the voice and the result is exact.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: kit slot used as voice-local band index
- confidence: sure

## A completed subject fade hides the subject in earlier numbered frames at the same mix time
- where: src/engine/history/tape/project.ts:275 (recall)
- scenario: Start an at-rest fade and make two paused frames at the same mix time. In the first, a patch that reads recorded host input still returns a non-rest pose. Change the input before the second so the patch returns rest and the subject settles. Project the first frame by number while the voice still exists. The historical record inherits the later rest from the live record because its timestamp matches, so the patch no longer contributes the earlier non-rest pose.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/subject/subject.ts, src/engine/history/history.ts
- size: design
- cause: subject rest has a timestamp but no frame number
- confidence: sure

## A late immediate subject fade changes an earlier numbered frame
- where: src/engine/history/tape/project.ts:215 (copyBack)
- scenario: With history enabled, sync and probe subject A, then save the frame number. Before syncing again, call the voice handle's fade with subject B and over 0. B has never been probed and the voice otherwise reaches everyone. Project B at the saved frame. The copy keeps the parted entry because its sequence equals the frame's, so B is omitted even though the fade was called after that frame was read.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/history/seek/leavings.ts
- size: design
- cause: per-subject fades reconstructed without strict frame ordering
- confidence: sure

## Fixed intervals can report exact when a step reads the frame's weight
- where: src/engine/history/tape/doubt.ts:70 (doubtOf)
- scenario: Cue a stateful patch with stepMs 10 whose step adds setting.weight to state and whose at returns that state. Give the voice a clock-driven weight that climbs linearly from 0.2 at time 0 to 0.8 at time 30. Probe at 0, then project 30 and compare with live probes at 10, 20 and 30. All three projected steps see weight 0.8, while the live steps see 0.4, 0.6 and 0.8. The projected pose differs and assessment reports exact.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed tick locations treated as fixed step inputs
- confidence: sure

## A dropped mix's announcement still adds a read ahead sample
- where: src/engine/history/tape/ahead.ts:131 (nextEvent)
- scenario: On a shared transport, one mix announces a mark at 100 and is dropped before that time. The other mix runs a variable-step patch that adds dt squared to state. Starting from a probe at 0, project the second mix at 200. The dropped mix's announcement still splits the projection into two 100 ms steps, although transport.marks omits the announcement and no known event remains at 100.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: announcement scan ignores transport membership
- confidence: sure

## Read ahead loses the last sample time of a voice without a patch step
- where: src/engine/history/tape/copy.ts:232 (carry)
- scenario: Probe at 0, announce a mark at 100, and project at 200 with a stateless patch and a clock-driven weight signal that returns setting.dt / 200 capped at 1. A real probe at 100 updates the record's last probe time, so the next probe's dt is 100. The projected stage at 100 is probed, but handing its record forward clears probed without moving stepped up to 100. The projected signal sees dt 200 and returns full weight instead of half.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: record handoff clears the probe time used by prime
- confidence: sure

## A frame with only late tape calls skips its pre-call resting sample
- where: src/engine/history/tape/ahead.ts:49 (playAhead)
- scenario: Start a fade at rest before the seek point. In a later frame a subject's patch first reaches rest, then the host seeks that voice's handle after probing the frame, moving it to a non-rest pose. Keep a second non-resting subject on the voice so the fade stays alive. Seek the mix back and project past that frame. When the handle seek is the first taped call in the frame, read ahead plays it before sampling the subject and marks the stop as a non-frame. The projected subject contributes again, although live play already took it out at rest.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: replay only splits early and late calls when an early call preceded them
- confidence: likely

## Assessment omits a channel named __proto__
- where: src/engine/history/tape/doubt.ts:11 (doubts)
- scenario: Build a kit with a computed own channel name ['__proto__'] and assess its projection. The pose fold handles that channel as an own property. Assessment assigns a string through the ordinary object's inherited prototype setter, so the returned assessment has no own channel entry.
- evidence: read
- severity: low
- fix:
- size: line
- cause: channel names assigned through an inherited setter
- confidence: sure

## Numbered projection restores a mix dropped before that frame was read
- where: src/engine/history/tape/project.ts:77 (projectAll)
- scenario: Sync a transport with history and two mixes, drop mix A before probing mix B, then save B's frame number. A numbered projection of that frame allows of(A) and can return A's old pose. The drop happened before the frame was read, so A should be absent, as it also is after a seek to that frame.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: numbered projections treat every same-frame mix drop as late
- confidence: sure

## Assessment includes a role member whose last-channel value lost
- where: src/engine/history/tape/doubt.ts:37 (doubts)
- scenario: Cue two members of one role writing a last() channel. Give the earlier member an input-dependent weight of 0.2 and the later member a constant weight of 1. The later member supplies the entire channel and also guarantees the band passes. The earlier member cannot win even if its unknown input makes its weight 1, because ties go to the later member. Assessment still reports held by counting both members' deltas.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/role.ts
- size: design
- cause: assessment checks the role's band but not the winning member
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 10 findings, files read: 5 -->
