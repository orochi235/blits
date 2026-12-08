## Handle option copies drop inherited values before applying the operation
- where: src/engine/voice/handle.ts:249 (VoiceHandle.fade), src/engine/voice/handle.ts:220 (VoiceHandle.seek), src/engine/voice/handle.ts:264 (VoiceHandle.rise)
- scenario: Pass a structurally typed options instance with a prototype getter for `subject` and an own `over = 0` to `fade` on a live voice. The spread drops `subject`, so the call retires the whole voice when it should remove only that subject. A prototype getter returning `state: 'keep'` on seek options also disappears, so the seek rebuilds state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: spread snapshots only own enumerable options
- confidence: sure

## A rejected fade can make later reads require history
- where: src/engine/voice/handle.ts:252 (VoiceHandle.fade)
- scenario: Cue a looping stateless patch with a rested channel in a mix without history, then sync twice and call `h.fade({ over: -1 })`. The fade rejects the duration before starting any fade, but the handle has already set `voice.written`. A subsequent read back to a frame between those syncs now throws that the handle has been written to, although the rejected operation changed no playback controls.
- evidence: read
- severity: low
- fix:
- size: function
- cause: write marker set before option validation
- confidence: sure

## Seeking or changing rate during a pre-start fade advances the starting playhead
- where: src/engine/voice/handle.ts:188 (VoiceHandle.ramp), src/engine/voice/handle.ts:226 (VoiceHandle.seek)
- scenario: At mix time 0, cue a rate-1 voice for time 100, start a 500 ms fade on it, call `seek(30)`, then cancel the fade with `rise()` before the next sync. The rise puts the unstarted voice back into pending, but its clock is now anchored at 0, so at its scheduled start it reads 130 ms instead of 30 ms. Setting `rate = 2` in the same sequence without the seek makes it start at 100 ms instead of 0.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pre-start clock handling checks the fade state instead of whether playback has started
- confidence: sure

## Rewriting a child's rate at a restored clock anchor leaves an old future rate change armed
- where: src/engine/voice/handle.ts:200 (VoiceHandle.ramp)
- scenario: On a long-running child, set its rate to 2 at owner time 100 and to 3 at owner time 200. Reverse the owner to exactly 100 so the child restores its first rate change, set the child rate to 4 there, then run the owner forward again. At 200 the old change to rate 3 comes back and replaces the child's playhead as well. The new write should discard that future clock, as it does when made between old anchor times.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the same-anchor path preserves the future clock list
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 4 findings, files read: 1 -->
