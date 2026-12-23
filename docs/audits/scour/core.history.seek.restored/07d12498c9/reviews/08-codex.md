## A known absence at a cut falls through to the subject's later life
- where: src/engine/history/seek/restored.ts:200 (Restored.from)
- scenario: On a taped mix with a long-lived stateless voice, take a frame before a subject has been probed. Fade that subject out of the voice with zero duration, drop it, and probe it again so it has a new reaching record. Seek back to the initial frame. The first leaving after the cut has no held record, so the pending restoration explicitly holds undefined. The nullish fallback takes the later reaching record anyway. The stateless restore path preserves that record's cached target and stagger answers, where a subject absent at the cut should be met afresh. Historical projection has the same fallback through Leavings.at.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts, src/engine/history/tape/project.ts
- size: design
- cause: conflating a leaving that establishes absence with no leaving
- confidence: sure

## Unread subjects from discarded branches accumulate in a long-lived voice
- where: src/engine/history/seek/restored.ts:129 (Restored.back)
- scenario: With a long-lived voice and taped history, start at a frame before a batch of string-keyed subjects is first probed. Probe and drop them, seek back before the batch, and fork the tape with another host write. Repeat with fresh IDs and no further reads of the discarded subjects. Each seek stores the discarded records in went. Dropping the subjects already happened before those entries were created, and aging the tape does not prune went. The strong map therefore grows with every discarded batch even though those subjects had no state at the retained branch point.
- evidence: read
- severity: medium
- size: design
- cause: pending restorations strongly retain discarded lives without an expiry path
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 2 findings, files read: 3 -->
