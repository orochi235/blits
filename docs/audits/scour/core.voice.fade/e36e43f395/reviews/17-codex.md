## Fading a voice again during its rise can make it louder
- where: src/engine/voice/fade.ts:301 (beginFade)
- scenario: Fade a constant-weight voice over 100 ms, let it reach weight 0.5, rise over 100 ms, then fade again immediately over 100 ms. The old rise remains active and multiplies the new outgoing ramp. Twenty milliseconds later the weight is 0.7 × 0.8 = 0.56, above the 0.5 where the second fade started. A fade out should descend from its current weight.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts, src/engine/voice/voice.ts
- size: design
- cause: old rise keeps climbing during the new fade
- confidence: sure

## Replaying a drop can move its position removal to the wrong side of a frame read
- where: src/engine/voice/drop.ts:54 (drop)
- scenario: In a taped mix, place and position a subject inside an around signal, sync and probe it, then drop it at that same mix time. Seek back and replay past the drop without probing that frame. The tape supplies the original late phase through beforeRead, but drop uses the replay mix's looked flag and can save the position removal as early. A historical projection of that frame then loses the subject's position and around weight even though the original probe saw both.
- evidence: read
- severity: medium
- size: line
- cause: position history ignores the recorded read phase
- confidence: likely

## Immediately fading out a subject can change an already-created projection
- where: src/engine/voice/fade.ts:132 (part)
- scenario: Advance a subject with a patch that steps state, create an ahead projection, and leave that projection's subject unread. Call the handle's fade with that subject and over 0 in the same frame. The old projection still includes the voice, but its lazy record lookup now finds no live record and starts from fresh state. Reading it before the fade would have advanced the existing state. The immediate fade needs to preserve the outstanding projection's record before deleting it, as drop does.
- evidence: read
- severity: medium
- size: function
- cause: immediate removal bypasses outstanding projection settlement
- confidence: sure

## Subject fades bypass the no-history guard for writes to a handle
- where: src/engine/voice/fade.ts:46 (fadeVoice)
- scenario: With history disabled, probe a stateless keyframe voice whose stagger callback reads a mutable delay. Start a timed fade for that subject, probe partway through it, then sync through the end so the subject record is removed. Change the delay and project back to the sampled time inside the ramp. The subject fade returned before setting written, so the no-history guard accepts the read. The reconstructed ramp can use a fresh stagger answer and produce a different pose. The documented guard should refuse the historical read after this handle write.
- evidence: read
- severity: medium
- size: line
- cause: subject fade returns before the handle-write flag
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade-options.ts
src/engine/voice/fade.ts
src/engine/voice/sample-setting.ts

<!-- done: 4 findings, files read: 4 -->
