## Position edits can leave a blend's weights cached at the old positions
- where: src/engine/mix/plot.ts:68 (moved), src/engine/mix/plot.ts:79 (put)
- scenario: Plot several subjects, with one at the center of a ball, and use `mix.around(ball)` as the selector for a blend between two distinct lane-compatible poses. Probe the subjects across frames so the blend is filled on lanes. After a filled probe, move the center subject half a radius with `put` or by editing the array and calling `moved`, then probe at the same mix time before another sync. Both edit paths ask the lanes to refill but leave the frame unchanged. The refill can reuse the blend read for that frame and keep selecting the pose for the old position. Calling `plot` with the same new positions advances the frame and gives the new pose.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: unchanged frame key after position edits
- confidence: sure

## An anchor can miss its first sync when it waits on a mark announced before the clock starts
- where: src/engine/mix/move.ts:63 (moveTo)
- scenario: Before the first sync, announce `go` without an explicit timestamp and cue a voice anchored with `{ with: 'go' }` on the same mix. The first sync calls `place` while the mark still has no time, then assigns the mark its first timestamp. The anchor still waits after that sync and starts only on a later one. If the gap between syncs is longer than the voice's duration, the voice can retire without ever contributing to a probe. On a shared transport, a mix visited after the first one can resolve the same mark in that first sync if the mark has a shared score.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: mark timestamps assigned after anchor resolution
- confidence: sure

## Dropping the last subject leaves its voice fading at rest indefinitely
- where: src/engine/mix/move.ts:315 (visitOne)
- scenario: Extend the handover-at-rest drop case in `test/blending.test.ts` to a voice with one probed subject. Start `fade({ at: 'rest' })` without a deadline, then drop that subject before it rests. Dropping correctly removes the outstanding record and reduces `seen` to 0, but the explicit positive-count check prevents retirement on every subsequent sync. The voice remains live in the mix and its `done` promise never resolves even though the drop removed its last outstanding contribution.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: no distinction between an unread fade and one whose last subject was dropped
- confidence: sure

## A blend can ignore a ball moved between probes even for subjects inside both bounds
- where: src/engine/mix/hosts.ts:124 (laneHost.signal)
- scenario: Use a ball's `mix.around(ball)` as the selector between two lane-compatible keyframe poses over several plotted subjects. Probe all of them across frames so the blend is filled on lanes. After a filled probe of the center subject, move the ball by half its radius, then probe that subject again in the same frame. The subject is still inside the bound as found for that frame. `ballsStand` invalidates the lane fill, but `laneRead` uses the selector value cached before the ball moved. The pose still gets the center's selector value of 1 where the documented same-frame behavior calls for 0.5 with linear easing.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts, src/engine/mix/signals/around.ts
- size: function
- cause: blend cache validity omits the ball state that invalidated the fill
- confidence: sure

## Spatial calls can change a mix after its transport drops it
- where: src/engine/mix/plot.ts:17 (plot), src/engine/mix/plot.ts:49 (place), src/engine/mix/plot.ts:68 (moved), src/engine/mix/plot.ts:79 (put)
- scenario: Plot a subject, probe it under an `around` voice, and call `transport.drop(mix)`. A subsequent `mix.put` still writes into the caller's array and a subsequent `mix.plot` still replaces the dropped mix's positions. The transport contract says the dropped mix takes no more calls and reads as it stood at the drop. These calls bypass the attached check that protects other mixer mutations.
- evidence: read
- severity: low
- fix: src/engine/mix/plot.ts
- size: line
- cause: missing attached check on spatial mutations
- confidence: sure

## Booking on a dropped mix creates a booker that cannot run
- where: src/engine/mix/hosts.ts:43 (book)
- scenario: Drop a mix from a transport and then call `mix.book` with a clock and take callback. The call succeeds and stores the booker and callback on the dropped mix, but the transport never visits it on sync. The documented dropped-mix contract disallows further calls, as enforced for `cue` and `announce`.
- evidence: read
- severity: low
- fix: src/engine/mix/hosts.ts
- size: line
- cause: missing attached check on booker registration
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 6 findings, files read: 3 -->
