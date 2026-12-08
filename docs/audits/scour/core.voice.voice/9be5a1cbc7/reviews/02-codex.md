## History restores a fitted child's clock without restoring whether the fit skipped it
- where: src/engine/voice/voice.ts:529 (Voice.take)
- scenario: A span refits and skips a child after a recorded frame, then the host seeks back to that frame. The child's old clock comes back, but its skip flag remains from the later fit. Quiet visibility and subsequent refits can treat the restored child as skipped. Seeking across a fit should restore the skip flag with the clock.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: design
- cause: current skip flag omitted from control snapshots
- confidence: sure

## Reading ahead can move a live subject's sleeping fade
- where: src/engine/voice/voice.ts:865 (Voice.copy)
- scenario: Start a per-subject fade while the mix is asleep, then project ahead with no tape call due before the projection time. The projection wakes its copy, and wakeVoice puts the retimed ramp into the shared parts map. The real next sync finds the ramp already marked awake at the projected time. It should start the fade at the real sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts, src/engine/history/tape/ahead.ts
- size: function
- cause: projection aliases the live map of parting ramps
- confidence: sure

## A numeric channel key throws when its patch is cued
- where: src/engine/voice/voice.ts:137 (written)
- scenario: Use a pose type with channel 0, a kit with property 0, and a custom patch with writes: [0]. Kit validation finds the property, but the voice looks up the number 0 in a map built from Object.keys, which contains the string "0". The constructor reads lerp from undefined instead of cueing the patch.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/voice/cue.ts
- size: design
- cause: property key cast without runtime normalization
- confidence: sure

## Consuming restored keep state can mutate the history store's record
- where: src/engine/voice/setting.ts:20 (keeping)
- scenario: An in-memory HistoryStore returns the same paged record objects from successive loads. A restored voice claims queued keep values by shifting the store's array and can then mutate the claimed objects. A later load of the same record can lose or see advanced state instead of the original snapshot.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: function
- cause: restored keep queue and values alias paged data
- confidence: sure

## Replaying a parked cue can read subject records from its discarded future
- where: src/engine/voice/voice.ts:559 (Voice.park)
- scenario: After a cue, replace the voice for one of its subjects and let that subject fade out under history. Seek to before the cue, replay the cue, and branch before the replacement. A historical projection on the new branch can recall the old leaving record because park cleared the live subjects and fade maps but retained left. The replayed cue should have no record of that discarded leaving.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: subject leaving history survives parking
- confidence: sure

## Projecting a sleeping cue overwrites its saved start for replay
- where: src/engine/voice/voice.ts:865 (Voice.copy)
- scenario: Cue a voice while asleep with history enabled and project ahead before the real sync. When the projection wakes the copy, it writes the projected start and anchor into first, the live voice's saved cue controls. Seek back to before the cue while it still has not woken, then read ahead through the re-cue. Parking restores the projected time as the start, where the original snapshot still had a pending start. The read should not depend on whether an earlier projection ran.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: projection shares a mutable cue snapshot
- confidence: sure

## Hit booking loses the crossing time when both a child and its owner run backward
- where: src/engine/voice/voice.ts:673 (Voice.timeAt)
- scenario: A child starts at its 100 ms end with rate -1 under a forward owner. The owner reaches 60 ms and reverses, so the child's elapsed rises from 40 ms and crosses a hit at 70 ms when the owner reaches 30 ms. timeAt uses the forward-only inverse on the child, which maps 70 ms to its anchor at owner time 0. Booking receives the time the child reaches its end instead of the hit crossing and can discard the hit at the end boundary.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: inverse ignores the child's negative local rate
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 7 findings, files read: 2 -->
