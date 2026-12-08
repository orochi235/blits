## Class-based options lose their getters before the handle applies them
- where: src/engine/voice/handle.ts:220 (VoiceHandle.seek), src/engine/voice/handle.ts:249 (VoiceHandle.fade), src/engine/voice/handle.ts:264 (VoiceHandle.rise)
- scenario: Pass an options object whose class defines `get over() { return 0; }` to a voice with a nonzero default fade. The spread drops the inherited getter and the voice ramps using the default instead of fading immediately. A prototype `state` getter returning `'keep'` likewise gets dropped, so a seek rebuilds state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: option snapshots copy only own enumerable properties
- confidence: sure

## An ineffective fade or rise can disable read-back without history
- where: src/engine/voice/handle.ts:252 (VoiceHandle.fade), src/engine/voice/handle.ts:267 (VoiceHandle.rise)
- scenario: On a history-free mix with a stateless voice that can be projected backward, call `rise()` while the voice has no fade, or call `fade({ over: -1 })` and catch the validation error. The voice's playback is unchanged, but the same backward projection now throws because `stands` sees `voice.written`.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/mix/hosts.ts
- size: function
- cause: sets the history eligibility flag before knowing a fade changed anything
- confidence: sure

## Clock writes during a pre-start fade take effect before the voice starts
- where: src/engine/voice/handle.ts:188 (VoiceHandle.ramp), src/engine/voice/handle.ts:226 (VoiceHandle.seek)
- scenario: At mix time 0, cue a rate-1 voice for time 100, start a long fade, call `seek(20)`, then call `rise()` before time 100. The fade made the voice's state `fading` even though it had never started, so seek anchors 20 at mix time 0. Rise restores `pending` and the voice starts on time, but its clock reads 120 at the start instead of 20. Replacing the seek with `ramp(2, 100)` likewise starts the ramp at mix time 0, so the voice opens at rate 2 instead of beginning the ramp at rate 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checks the pending state instead of whether the voice has started
- confidence: sure

## A child seek erases the previous clock segment when its owner rewinds
- where: src/engine/voice/handle.ts:229 (VoiceHandle.seek)
- scenario: With history, let an owner and child start at 0, set the child's rate from 1 to 2 at owner time 100, and seek the child at owner time 200. Run the owner backward to 150. The seek moved the child's anchor to 200 without saving its rate-2 segment in the owner's rewind stack. The rewind restores the original rate-1 clock, although the rate-2 write should still be in effect between 100 and 200.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek rebases the owned clock without preserving the segment that it replaces
- confidence: sure

## A rate write at an owned clock's restored anchor can be overwritten by a discarded future rate
- where: src/engine/voice/handle.ts:200 (VoiceHandle.ramp)
- scenario: Set a child's rate to 2 at owner time 100 and 3 at 200. Run the owner back to exactly 100, then set the child's rate to 4. The rewind restores the rate-2 anchor and queues rate 3 for later. Because the new write is at the restored anchor, it skips `replacing` and leaves that future entry queued. Returning to 200 silently changes the rate back to 3, whereas a write away from the anchor cuts off that old change.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cutting future clocks is coupled to saving the previous anchor
- confidence: sure

## An infinite handle weight turns a zero-weight subject into NaN
- where: src/engine/voice/handle.ts:63 (plainWeight), src/engine/voice/handle.ts:143 (VoiceHandle.weight)
- scenario: Set `h.weight = Infinity` on a voice with a weight signal that returns 0 for one subject. Validation accepts the value. The fold multiplies 0 by Infinity and its clamp preserves the resulting NaN. The silent subject gets a NaN weight instead of zero, and the same invalid product is possible when the fade envelope is zero.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: line
- cause: validation allows infinities that can produce NaN in weight multiplication
- confidence: sure

## Files read

src/engine/voice/handle.ts
<!-- done: 6 findings, files read: 1 -->
