## Nested keep initializers restore state to the wrong owners after paging
- where: src/engine/voice/setting.ts:20 (keeping)
- scenario: A patch calls keep(outer, initOuter), where initOuter uses keep(inner, initInner) to obtain a separate counter. After the subject record is packed and revived, the next keep(outer, initOuter) returns the inner counter instead of the outer state. An initializer that depends on the outer state's fields can then read undefined or throw.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: kept values are serialized in initialization completion order and restored in call entry order
- confidence: sure

## A history seek restores a span child's clock without restoring whether it was skipped
- where: src/engine/voice/voice.ts:542 (Voice.take)
- scenario: With history enabled, let a span fit a child normally, then refit under pressure so the child is skipped. Seek back to the frame before that refit. The child's original clock comes back with skipped still true, so fading or removing it can bypass the parent refit that an ordinary child triggers. Seeking across a refit that clears a skip has the inverse problem.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: skipped is absent from the controls snapshot and restore
- confidence: sure

## Replaying a parked cue can project subject state from its previous run
- where: src/engine/voice/voice.ts:559 (Voice.park)
- scenario: With history snapshots enabled, cue a stateful voice, probe a subject through several frames, then drop or fade out that subject. Seek to before the cue and replay past it, stopping before the original drop. Project back within the replayed voice's lifetime. Its old leaving still wins over the replayed subject's record in recall, so a snapshot from the discarded run can supply the state even if the subject was sampled differently during replay.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: parking replaces the subject store and fade maps but retains future leavings
- confidence: sure

## Seeking to a reverse voice's held first frame restores it as live
- where: src/engine/voice/voice.ts:728 (Voice.stateAt)
- scenario: Cue a finite keys patch at rate -1 with freeze: 'before', sync until it finishes backward and holds its first frame, then advance and seek back to that held frame. The voice was frozen there, yet stateAt restores it as live. The voice description and the mix's stillness check then disagree with the original frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: state reconstruction checks only the forward freeze boundary
- confidence: sure

## A pending voice with freeze before can show a middle frame before its start
- where: src/engine/voice/voice.ts:823 (Voice.shownTime)
- scenario: On the general fold path, cue a 100 ms keys patch with linear stops from 0 to 100 for a future start with freeze: 'before' and seek: 50. Probe before the start. rawAt supplies 50 and before marks it early, but shownTime still returns 50. The patch shows its midpoint during the wait, although freeze: 'before' promises the first frame until the voice starts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: early frozen reads pass the pending anchor elapsed through as playing time
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 5 findings, files read: 2 -->
