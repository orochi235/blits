## Spreading a blend selector's setting loses its keep method
- where: src/engine/voice/sample-setting.ts:132 (SelectorSetting.keep)
- scenario: Extend the selector in test/engine/mix/signals/blend.test.ts's setting-copy test to pass `{ ...setting }` to a typed helper that uses `keep` to store the selector's smoothing state. The copy type still exposes `keep`, but calling it throws because the prototype getter was omitted by the spread. The forwarded copy should expose the selector's keep function just as it exposes its frame gap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: keep is a prototype getter on a setting that supports spreading
- confidence: sure

## Fading one voice's subject resets the motion still playing on another voice
- where: src/engine/voice/fade.ts:134 (part)
- scenario: Cue the same tween twice, as in test/engine/voice/stagger-seek.test.ts's shared-motion clock test, with both voices reaching a subject. Probe the subject, retarget the tween for it, and sync partway through that change. Fade the subject out of the newest handle with `over: 0`. The newest handle owns the patch clock, so part releases the patch's sole run for the subject, including its retarget. The older voice still reaches the subject and starts a fresh run from the original tween instead of continuing the existing retarget.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: patch clock ownership is treated as exclusive use of the subject's run
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade-options.ts
src/engine/voice/fade.ts
src/engine/voice/sample-setting.ts

<!-- done: 2 findings, files read: 4 -->
