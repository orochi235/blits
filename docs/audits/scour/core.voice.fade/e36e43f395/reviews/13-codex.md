## Fading one voice can reset the spring another voice is still playing
- where: src/engine/voice/fade.ts:134 (part)
- scenario: Cue the same spring twice without replacement, both over subject a on the same mix and channel, with lanes off. Probe a, retarget the spring, and let it move. Fade a out of the second voice with over: 0. The second cue owns the shared motion, so part releases its run for a. The first voice still reaches a but now reads a fresh run instead of continuing the retargeted spring.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: design
- cause: patch clock ownership is used as subject run ownership
- confidence: sure

## A blend selector's copied setting loses keep
- where: src/engine/voice/sample-setting.ts:132 (SelectorSetting.keep)
- scenario: In a stateful blend selector, spread the setting as in the frame-gap snapshot test and forward the copy to a helper that updates its accumulator through setting.keep. TypeScript exposes keep on the copy because it is a public getter, but object spread skips the prototype getter. The helper throws instead of accessing the blend's state.
- evidence: read
- severity: low
- fix: src/engine/voice/sample-setting.ts
- size: function
- cause: keep is inherited by a setting that supports copying by spread
- confidence: sure

## A subject fade can erase the state a previously created projection needs
- where: src/engine/voice/fade.ts:248 (letGo)
- scenario: Probe a subject on a looping stateful patch until its accumulator has advanced. Create a projection ahead and leave that subject unread in it. In the same live frame, fade the subject out with over: 0, then probe it through the projection. The projection still has the original voice with no subject fade, but it borrows the subject record lazily and the live fade deleted it. The projection initializes fresh state instead of continuing from the accumulated state, so its result depends on whether it was probed before the fade.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/outstanding.ts, src/engine/history/tape/copy.ts
- size: function
- cause: subject fade deletes a live record before outstanding projections preserve it
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade-options.ts
src/engine/voice/fade.ts
src/engine/voice/sample-setting.ts

<!-- done: 3 findings, files read: 4 -->
