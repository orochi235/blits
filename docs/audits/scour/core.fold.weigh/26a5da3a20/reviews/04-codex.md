## Capped replay adds a step before a partially completed read
- where: src/engine/fold/step-batches.ts:22 (noteBatch)
- scenario: With stepMs 10 and maxDt 20, probe at 0 and next at 100. The step at 90 increments state and the step at 100 throws once. The caller catches the error, advances to 150, and probes successfully. Seeking back to 150 from a later frame with a snapshot interval of 200 reconstructs the batch ending at 90 by taking the last two due steps, at 80 and 90. Play took only 90 in that batch. The extra step changes the restored state.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: the batch records its completed ending tick without the first tick actually taken
- confidence: sure

## The cutoff check can warn using an older callback time than play uses
- where: src/engine/fold/weigh.ts:421 (diagnosticWeight)
- scenario: With lanes off, use a stateless patch whose signal for one subject is positive only when setting.dt exceeds 15 ms. Probe the subject every 10 ms with a finder that includes it for the first seven frames and omits it on the eighth. On the eighth frame the cutoff check reads a 20 ms gap from held.stepped and warns that the finder missed a positive weight. If the finder included it, prime would read a 10 ms gap from the preceding probe and its weight would be zero.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the isolated diagnostic skips the stateless clock update performed by prime
- confidence: sure

## Capped frame catch-up loses steps when the transport forgets intermediate frames
- where: src/engine/fold/step-batches.ts:22 (noteBatch)
- scenario: Use catchUp 'frames', stepMs 10, maxDt 20, and history with ms 300 and every 200. Sync every 30 ms and probe a stateful subject at 0 and 150 only. The probe at 150 increments a step counter ten times, twice for each of 30, 60, 90, 120 and 150. Continue syncing to 420, then seek to 150 and probe. The snapshot is still from 0 and the retained frames start at 120. The probe rebuilds from 120 and 150 for four steps because the batch log stored only the last tick of the whole read and cannot supply its missing subdivisions.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: the log collapses multiple capped intervals from one probe into a single end tick
- confidence: sure

## Files read

src/engine/fold/step-batches.ts
src/engine/fold/weigh.ts

<!-- done: 3 findings, files read: 2 -->
