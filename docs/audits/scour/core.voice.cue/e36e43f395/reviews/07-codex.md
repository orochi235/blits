## A failed cut makes a binding permanently skip the rest of its teardown
- where: src/engine/voice/bind.ts:52 (bind.drop)
- scenario: Cue two looping voices through one binding and sync. Have the mix's reduce callback throw once during the first zero-duration fade in drop(). The cuts and subject drop abort, but dropped is already true. Once reduce recovers, retrying drop returns immediately and the bound voices keep playing.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: teardown is marked complete before the cuts can fail
- confidence: sure

## Wake listeners can observe a binding halfway through drop
- where: src/engine/voice/bind.ts:53 (bind.drop)
- scenario: Cue two looping voices through a binding, sync, then subscribe with mix.onWake(() => mix.probe(subject)). When drop cuts the first voice, that handle write wakes the listener before the second cut and before mix.drop. The listener can publish a pose still contributed by a voice from the binding being dropped.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts, src/engine/mix/mixer.ts
- size: function
- cause: each individual cut can flush wake listeners
- confidence: sure

## One throwing reduce callback can strand every other voice due in the frame
- where: src/engine/voice/due.ts:267 (popDue)
- scenario: Cue two finite voices ending at the same sync. Have the mix's reduce callback throw once when the first voice begins its natural fade. The queue has already removed and invalidated both voices' entries, but moveTo aborts before rescheduling either. After reduce recovers, subsequent syncs can leave both live and their done promises pending indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts, src/engine/mix/move.ts
- size: function
- cause: batch entries are consumed before their visits can complete
- confidence: sure

## A failed anchored cue leaves a voice in the mix without a handle
- where: src/engine/voice/cue.ts:122 (cue)
- scenario: After sync, cue a voice with a numeric anchor.start and a fade-in while the mix's reduce callback throws. enter inserts the voice into mix.cued before place asks reduce, and the throw bypasses handle creation. After the callback recovers, mix.voices() can contain undefined, and retrying the cue can leave two voices playing.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/time/place.ts
- size: design
- cause: cue publishes the voice before callback-dependent placement succeeds
- confidence: sure

## A replacement on a sleeping mix removes the old voice while the new one is pending
- where: src/engine/voice/cue.ts:87 (cue)
- scenario: Let a tagged spring on an explicit subject settle at a nonzero value and read mix.inert so the mix sleeps. Cue a new spring on the same subject with replaces set to that tag, a from value matching the old pose, and no explicit start. The replacement passes the starts-at-cue check, but its actual start is Infinity until sync. enter removes the old voice immediately, so a probe before the next sync can show the channel rest instead of a continuous handoff.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/replaces.ts
- size: function
- cause: replacement validation bypasses the actual deferred start
- confidence: sure

## Cueing a shared tween on an angle mix rewrites the linear mix's running stretch
- where: src/engine/voice/cue.ts:293 (motionChannel)
- scenario: Cue a 100 ms linear numeric tween from 350 to 10 on a sum channel and probe its subject so the stretch exists. Cue the same patch on another mix with an angle channel of turn 360. Both channels pass the scalar check, but the second cue rewrites the shared target to 370. At 50 ms the first mix can show 360 instead of 180 even though its own cue and channel never changed.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/values/motion/motions.ts
- size: design
- cause: one mutable channel configuration and stretch store serve incompatible active channels
- confidence: sure

## Calling rise on an unfaded voice disables readback without history
- where: src/engine/voice/handle.ts:297 (VoiceHandle.rise)
- scenario: In a mix without history, cue a stateless looping patch at time 0, sync to 100, and project time 50. Call rise() on the live voice to cancel any fade. beginRise has nothing to undo, but rise sets written anyway. The same projection now throws that history is required even though the voice's controls and past pose never changed.
- evidence: read
- severity: low
- fix: src/engine/voice/handle.ts, src/engine/voice/fade.ts
- size: function
- cause: a no-op rise is marked as a control change
- confidence: sure

## Files read

src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 7 findings, files read: 4 -->
