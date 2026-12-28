## An immediate subject fade can leave the subject visible before a voice's scheduled start
- where: src/engine/voice/fade.ts:79 (fadeSubject)
- scenario: Before the first sync, cue a constant patch with `start: 500` and `freeze: 'before'`, then call `h.fade({ subject: a, over: 0 })`. At the first sync at 0, a probe of `a` can still show the frozen first frame. `nowFor` supplies the future start, and `aimsAt` still admits the subject until that timestamp. A zero-length subject fade should take the subject out at once.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: immediate exclusion stamped at the voice's future start
- confidence: sure

## A long-lived voice retains every object subject it has finished fading out
- where: src/engine/voice/fade.ts:129 (part)
- scenario: Keep one looping voice over all subjects and use per-subject fades to remove transient objects. After each fade ends, discard the object in the host. The voice deletes the subject record but keeps the object as a strong key in `parted` until an explicit drop, a motion change that brings it back, or voice teardown. With history disabled, repeating this grows retained subject memory for the lifetime of the voice. Exclusion should survive while the object can be probed again and should allow collection once the host discards it.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/drop.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/copy.ts, src/engine/history/tape/standing.ts
- size: design
- cause: strong keys for completed subject fades
- confidence: sure

## Fading one voice's subject can reset a motion run still used by another voice
- where: src/engine/voice/fade.ts:134 (part)
- scenario: Cue the same spring instance twice on one mix, both voices reaching `a` and neither replacing the other. Retarget `a` from 0 to 10 and let it move. Fade `a` out of the later voice with `over: 0`. That voice has the patch's `ownerId`, so `part` releases the shared run for `a`. The earlier voice still reaches `a` and now starts a fresh run from the spring's initial values, losing its retarget and velocity. The earlier voice should continue the run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: patch clock ownership mistaken for exclusive use of a subject's run
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade-options.ts
src/engine/voice/fade.ts
src/engine/voice/sample-setting.ts

<!-- done: 3 findings, files read: 4 -->
