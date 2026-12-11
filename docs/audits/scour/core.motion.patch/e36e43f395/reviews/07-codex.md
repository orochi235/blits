## A nested probe can replace an earlier vector in the outer keyframe sample
- where: src/values/motion/patch.ts:425 (readKeys)
- scenario: In a mix with lanes off, cue a two-channel keys voice with a stock vec channel first and a scalar channel second. Give subjects A and B different stagger times. In the scalar easing, use a guard to probe B once during a probe of A, at a frame where both are between stops. A's vector has already been placed in the outer delta using the voice's scratch array. B's nested read writes its own vector into that same array, so the outer probe folds B's vector for A.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/voice/voice.ts
- size: function
- cause: nested reads share the voice's mutable interpolation arrays
- confidence: sure

## A positive channel delay turns the phase of an infinite keys pass into NaN
- where: src/values/motion/patch.ts:223 (shift)
- scenario: Cue keys with duration Infinity, finite numeric stops (0, 10) and (1, 20), and delayBy returning 100. The clock holds the phase at 0 for an infinite pass. The delay formula evaluates 0 * Infinity, and the reader interpolates with NaN instead of holding the first stop at 10.
- evidence: read
- severity: low
- fix:
- size: line
- cause: delay normalization assumes a finite pass duration
- confidence: sure

## A standalone keyframe sample can mutate an authored object stop
- where: src/values/motion/patch.ts:505 (keyCopy)
- scenario: Author a keys patch for a last channel whose value is plain data such as { opacity: 0.5 }. Read the stop with patch.at, then assign 1 to the returned object's opacity. The next sample also returns 1 because the caller's object, the stored stop, and each returned sample all share the same reference. Editing a sampled delta should leave the authored stop at 0.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stop and sample copies retain plain object references
- confidence: sure

## A jump at a track’s last stop switches to the outgoing value at the exact stop
- where: src/values/motion/patch.ts:235 (locate)
- scenario: Author x stops (0, 0), (0.5, 10), and (0.5, 20) while another channel continues to phase 1. Just before 0.5 x approaches 10, but at exactly 0.5 it returns 20. The documented jump rule reads 10 at the shared phase and leaves from 20 immediately afterward, as it already does when x has a later stop. The same inclusive last-stop check appears in the numeric fast path and the captured-base path.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys.ts
- size: function
- cause: the end-of-track shortcut skips the first stop at an exact repeated phase
- confidence: sure

## Files read

src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 4 findings, files read: 2 -->
