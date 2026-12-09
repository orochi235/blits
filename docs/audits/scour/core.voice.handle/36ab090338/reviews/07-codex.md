## An owned seek before the ramp anchor undoes itself on the next frame
- where: src/engine/voice/handle.ts:249 (VoiceHandle.seek)
- scenario: Cue a long child under an owner with a start at owner time 100. While pending, ramp the child from 1 to 2 over 100 ms. Let it start, then seek the owner back to 50 and seek the still-live child to 20. The child reads 20 immediately. On the next sync, while owner time is still below 100, the child reverts to its original clock. The seek should stay in effect while the owner moves forward from 50, with the rate ramp still starting at 100.
- evidence: read
- severity: medium
- fix: src/engine/time/span-clock.ts, src/engine/voice/voice.ts
- size: design
- cause: the ramp anchor doubles as the history boundary for a seek made before it
- confidence: sure

## A fade deadline typechecks on paths that ignore it
- where: src/engine/voice/handle.ts:79 (fadeOptions)
- scenario: While debugging a motion's exit, call `h.fade({ at: futureTime, over: 300, deadline: 100 })` after switching its start from `'rest'` to a scheduled timestamp. The public type still permits the deadline, and the handle snapshots and records it, but fade dispatch only passes the time and duration to the scheduled fade. The type should reserve the deadline for the rest variant, where it has an effect.
- evidence: read
- severity: low
- fix: src/types/voice.ts, src/engine/voice/fade.ts
- size: design
- cause: whole-voice fade modes share an unconditional deadline field
- confidence: sure

## A child's handle reads the abandoned clock immediately after its owner seeks back
- where: src/engine/voice/handle.ts:180 (VoiceHandle.elapsed and VoiceHandle.rate)
- scenario: Start a looping child at owner time 0 with rate 1. At owner time 100 set its rate to 2, then at owner time 200 call `owner.seek(50)`. Read the child's handle immediately, before another sync or probe. It reports elapsed 0 and rate 2 by extending the second clock backward from elapsed 100 at owner time 100. At owner time 50 it should report elapsed 50 and rate 1. The owner seek schedules the child but leaves its old clock segment in place until the frame visits it.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/span-clock.ts
- size: function
- cause: owner seek leaves child clock restoration deferred past synchronous handle reads
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 3 findings, files read: 1 -->
