## Fading before a voice starts makes seek count time before the cue
- where: src/engine/voice/handle.ts:226 (VoiceHandle.seek)
- scenario: At mix time 0, cue a voice for time 100, fade it over 300 ms, then seek it to 25. The fade set its state to fading although it has yet to start. Seek reanchors the clock at time 0, so at the scheduled start its clock reads 125 at rate 1 instead of 25.
- evidence: read
- severity: medium
- size: function
- cause: checks pending state instead of whether the voice has started
- confidence: sure

## A rate ramp can run before a voice's scheduled start while it fades
- where: src/engine/voice/handle.ts:188 (VoiceHandle.ramp)
- scenario: At mix time 0, cue a voice for time 100, fade it over 300 ms, then ramp from rate 1 to 2 over 100 ms. The fading voice takes the live retime path, so its ramp has already completed at the scheduled start. It should start the ramp there at rate 1, as it would without the fade.
- evidence: read
- severity: medium
- size: function
- cause: checks pending state instead of whether the voice has started
- confidence: sure

## Handle option snapshots drop properties supplied by class getters
- where: src/engine/voice/handle.ts:249 (VoiceHandle.fade), src/engine/voice/handle.ts:264 (VoiceHandle.rise), src/engine/voice/handle.ts:220 (VoiceHandle.seek)
- scenario: Pass an options class instance with a prototype getter for subject and an own over field of 0 to fade. Spreading the instance drops subject, so the entire voice is removed immediately instead of just that subject. The same snapshot drops a prototype over getter for rise and a prototype state getter returning keep for seek, silently substituting the default.
- evidence: read
- severity: medium
- size: function
- cause: object spread copies only own enumerable properties
- confidence: sure

## Rewriting a child's rate at its restored anchor can leave an old rate change queued
- where: src/engine/voice/handle.ts:200 (VoiceHandle.ramp)
- scenario: Cue a looping child at owner time 0 with rate 1. Set the child to rate 2 at owner time 100, then run the owner back to exactly 0 so unfit restores the original clock and queues the rate-2 clock for later. Set the child to rate 3 at 0 and run the owner forward. Because the new write is at the restored anchor, it skips replacing and leaves the rate-2 clock queued. The child silently snaps back to the old clock at owner time 100.
- evidence: read
- severity: medium
- size: line
- cause: discarding future clocks is tied to saving an earlier anchor
- confidence: sure

## A child seek can be overwritten by an old rate change when its owner runs forward again
- where: src/engine/voice/handle.ts:228 (VoiceHandle.seek)
- scenario: Set a looping child's rate to 2 at owner time 100, then run its owner back to 50 and let unfit restore the earlier clock. Seek the child to 300 and run the owner forward to 100. The queued rate change restores its saved absolute elapsed time of 100, undoing the seek. If the old rate change still applies, it should carry the child's new position forward continuously.
- evidence: read
- severity: medium
- size: function
- cause: seek leaves queued child clocks with stale elapsed anchors
- confidence: sure

## A rejected fade or rise disables history-free readback
- where: src/engine/voice/handle.ts:252 (VoiceHandle.fade), src/engine/voice/handle.ts:267 (VoiceHandle.rise)
- scenario: On an otherwise eligible stateless voice in a mix without history, call fade or rise with over set to -1 and catch the RangeError. A subsequent read back that worked before now throws that the handle was written to. The methods set written before the host validates the duration, although the rejected operation changes no fade.
- evidence: read
- severity: low
- size: line
- cause: marks the voice as modified before validation
- confidence: sure

## A done handle's rate drops to zero when its voice is paged out
- where: src/engine/voice/handle.ts:170 (VoiceHandle.rate)
- scenario: Cue a finite voice at rate 1 with a pageable history descriptor and retain its handle. It reports rate 1 after finishing. Once later syncs move the voice outside the in-memory history window, the same handle reports 0 solely because paging clears its voice reference. The gone snapshot preserves the other scalar control, weight, but loses the rate.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: paged handle snapshot omits rate
- confidence: sure

## An explicit motion read can return a value for an excluded subject
- where: src/engine/voice/handle.ts:327 (VoiceHandle.read)
- scenario: Give a spring a known run for subject B using the patch's set method, then cue it with subjects restricted to A. Calling the handle's read for B at time 0 delegates to the spring and returns B's stored value and velocity. The handle API promises undefined for an excluded subject.
- evidence: read
- severity: low
- fix: src/engine/mix/hosts.ts
- size: line
- cause: motion read dispatch bypasses the voice's subject filter
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 8 findings, files read: 1 -->
