## Rewinding drops retains discarded string subjects beyond the history window
- where: src/engine/history/seek/restored.ts:129 (Restored.back)
- scenario: Keep a general stateful voice alive on a mix with a short history window and a tape. In each cycle, probe a fresh string subject for the first time, drop it in a later frame, and seek back to a frame before that subject was first probed but after the voice was cued. Advance on a new branch without probing the discarded subject. The seek takes its leaving out of the expiring log and puts its record into `went`, whose primitive keys are strong. There was no record for that subject at the destination, but the code only discovers that on a later lookup. Repeating with fresh IDs accumulates discarded records for the life of the voice, even after the history window has passed their frames.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: discarded lives are retained pending a lookup
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 1 findings, files read: 3 -->
