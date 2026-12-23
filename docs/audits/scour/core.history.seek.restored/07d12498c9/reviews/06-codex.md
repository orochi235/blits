## Seeking across a rejoin can restore a record from the rejoined life while the subject was still faded out
- where: src/engine/history/seek/restored.ts:200 (Restored.from)
- scenario: Fade out a subject that has no record for a stateless voice, rejoin it, and probe it so it gets a reaching record. Seek to a frame after the fade completed and before the rejoin. The rejoin explicitly logged a leaving with no record in `unpart`. Restoration falls through to the current reaching record, which `heldAt` accepts even with the restored parting in place. The stateless restore retains that record and counts it as reached. At the cut the subject had no record and was still parted. The same fallback in historical projection can select the rejoined record too.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts, src/engine/history/tape/project.ts
- size: design
- cause: an absent record in a matching leaving is conflated with no matching leaving
- confidence: sure

## Paused-frame expiry skips the supplied outgoing callback
- where: src/engine/history/seek/leavings.ts:75 (Leavings.expire)
- scenario: With the mix held at 100, a record left at frame 4 and the oldest retained frame at time 100 is now frame 5. Call `expire(100, collect, { at: 100, seq: 5 })` using the outgoing collector pattern in the leavings tests. The record is removed from both indexes without being handed to `collect`. The same record would be handed to the callback if it expired by time, and `outgoing` includes it for this paused cutoff.
- evidence: read
- severity: low
- fix: src/engine/history/seek/leavings.ts
- size: function
- cause: paused eviction omits the outgoing callback
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 2 findings, files read: 3 -->
