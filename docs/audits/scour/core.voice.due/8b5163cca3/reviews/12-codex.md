## A finite voice can finish a frame late at its exact elapsed-time edge
- where: src/engine/voice/due.ts:279 (dueOf)
- scenario: Sync at 0 and then at frame 2 of a 60 Hz fixed-step clock (2 * 1000 / 60). Cue a non-looping 10 ms patch there at voice rate 0.2 with zero fade-out. At frame 5 (5 * 1000 / 60), the forward clock computes (83.33333333333333 - 33.333333333333336) * 0.2 = 10, so a full visit ends the voice. The queue uses the inverse, 33.333333333333336 + 10 / 0.2 = 83.33333333333334, and skips that frame. The voice stays live and its completion waits for the next sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inverse clock calculation rounds the due time past the forward completion check
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 1 findings, files read: 2 -->
