## A fill callback can read an older weight for a subject whose row has yet to run
- where: src/engine/lanes/lane.ts:95 (keepProbed)
- scenario: Probe A and B from the lanes on consecutive frames, with B's reported weight changing from 1 to 0.5. On the next fill, have a laned patch or weight signal running for A call the voice handle's weightOf(B) before B's row runs. The fill counter has already advanced, so reported reads Row.PROBED, which still contains 1 until keepProbed reaches B. The last probe of B read 0.5.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts
- size: design
- cause: fill-wide read switch with lazy per-row snapshots
- confidence: sure

## Synchronous subject removal invalidates the lane row a fill is processing
- where: src/engine/lanes/lane.ts:430 (Lane.remove)
- scenario: Put a stateless weight signal on a laned keys voice with at least two probed subjects. On a later fill, have the signal call the handle's fade({ subject, over: 0 }) for its current subject and return a positive weight. If the current subject occupies the last position, Lane.remove clears records[p], so the keys branch resumes and throws when it assigns rec.probed. Otherwise the removal can move the last subject into p, where the resumed call stamps that subject's record and overwrites its weight. The loop then advances past the moved subject without folding its contribution.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/lanes/crowd/sample.ts, src/engine/lanes/pull/gather.ts
- size: design
- cause: synchronous swap-removal during position iteration
- confidence: likely

## Files read
src/engine/lanes/lane.ts

<!-- done: 2 findings, files read: 1 -->
