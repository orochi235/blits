## Restoring a kept value skips other owners initialized inside it
- where: src/engine/voice/setting.ts:40 (keeping)
- scenario: A patch calls keep(A, initA), and initA calls keep(B, initB) before returning A's state. The patch also reads B in later samples. History packing records A followed by B. After revival, the first keep(A) returns the saved A without invoking initA or consuming B. If a third owner C first calls keep before B is next read, C receives B's saved state instead of its own initializer result, and B loses its saved state.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/history/pack.ts
- size: design
- cause: flat positional serialization omits nested initializer boundaries
- confidence: sure

## Fixed-step catch-up applies a new playback rate to intervals before the rate change
- where: src/engine/voice/setting.ts:141 (VoiceSetting.settle)
- scenario: Start a looping patch with stepMs: 25 at rate 1, probe at 0, sync to 100, and write handle.rate = 2 before probing again. The tick stamped 25 evaluates the new clock backward from elapsed 100 at timestamp 100, obtaining elapsed -50 and then NaN after visibility handling. Sampling the same tick before the rate write gives elapsed 25. A step that integrates from elapsed or pass can therefore produce different state for the same interval depending on probe cadence.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/time/origin.ts
- size: design
- cause: deferred step reads use the current clock instead of the clock in force at the tick
- confidence: sure

## The Setting elapsed contract describes a different fixed-step clock
- where: src/engine/voice/setting.ts:139 (VoiceSetting.settle)
- scenario: Catch up from 0 to 125 ms with stepMs: 25 and read elapsed inside step. Setting's API comment says each interval receives the sample's elapsed time, which would be 125 for every call. The implementation and the catch-up test give the elapsed time at each individual interval end, starting at 25.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: line
- cause: stale API comment after per-interval sampling
- confidence: sure

## A nested probe changes which subject the outer setting keeps state for
- where: src/engine/voice/setting.ts:15 (keeping)
- scenario: With lanes disabled, probe A in a voice whose patch also reaches B. In A's at callback, probe B, then call setting.keep to initialize A's counter. Let B's at callback return directly so the nested probe terminates. The nested read primes the same voice's setting and leaves keepOn pointing at B. A's keep writes to B's record, so the two subjects can read and increment the same counter. The callback rule allows the nested probe.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/fold/contribution.ts, src/engine/mix/probe.ts
- size: design
- cause: reusable setting has no nested call context
- confidence: sure

## Parking a voice clears its records but keeps their paging keys
- where: src/engine/voice/voice.ts:603 (Voice.park)
- scenario: In a mix with a history store and a tape, cue a long-lived voice and probe subjects with distinct string keys. Seek to before the cue and let the tape cue the voice again. The voice starts with an empty subject store but its keyed set still contains every key from the abandoned play. Repeating with fresh subjects accumulates keys across discarded plays and makes later paging walk keys for records the voice no longer holds.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: park resets the record store without clearing its key index
- confidence: sure

## Pausing a backward voice above its last pass can finish it before it starts playing
- where: src/engine/voice/voice.ts:741 (Voice.endsAt)
- scenario: Cue a 100 ms patch at rate -1 with seek: 200 and no freeze, then pause it at elapsed 150 by setting its handle rate to 0. While moving backward the voice is hidden and its completion edge is 0. At rate 0, backs becomes false, endsAt uses the forward edge of 100, and timeWith reports that edge reached at the pause anchor. The move path treats zero heading as forward too, settles played true, and retires or fades the voice. Resuming at -1 can no longer play the pass that was still ahead when paused.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/mix/move.ts
- size: design
- cause: stationary clock loses its backward completion direction
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 6 findings, files read: 2 -->
