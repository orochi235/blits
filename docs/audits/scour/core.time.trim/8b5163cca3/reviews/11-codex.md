## Waking a rate edit can move the date of a rebuild made before sleep
- where: src/engine/time/stints.ts:336 (wokeStints)
- scenario: Seek a stateful voice with its default rebuild behavior, let the mix become inert at that same mix time, then change the voice's rate while it sleeps and sync to wake it. The stint number cutoff correctly leaves the pre-sleep seek in place, but wokeStints returns the shared mix timestamp to wakeVoice, which redates the pre-sleep rebuild to the wake. Stateful origins that use rebuiltAt then see a rebuild at a time when only the rate changed.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: function
- cause: rebuild attribution uses a shared timestamp without distinguishing pre-sleep and sleeping writes
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 1 findings, files read: 3 -->
