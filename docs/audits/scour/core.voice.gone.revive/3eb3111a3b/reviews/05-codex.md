## A paged voice loses its cue-time stagger answers for named subjects
- where: src/engine/voice/gone/revive.ts:414 (reviveVoice)
- scenario: Cue a described linear animation on a named subject with a stagger callback that reads a UI delay setting. Leave the subject unread, let the voice finish and page out, then change the setting from 20 ms to 80 ms. Prepare and seek to 50 ms into the voice and probe the subject for the first time. Revival calls namedOf again and the probe uses 80 ms, leaving the subject waiting instead of sampling the animation 30 ms in. In-memory history keeps the original answer on Named, and the packed Staggers ledger never records named subjects.
- evidence: read
- severity: medium
- fix: src/engine/subject/named.ts
- size: design
- cause: named stagger answers are regenerated from the current callback
- confidence: sure

## A motion voice that departs before an overlapping voice pages the surviving voice's runs
- where: src/engine/voice/gone/revive.ts:194 (archiveRuns)
- scenario: Cue described motion voice A, probe a subject, then cue voice B on the same patch while A is still live. Fade out A while B stays live. Drop and re-probe the subject in B after changing the value supplied by the patch's from callback. After A pages out, prepare and seek to A before B's cue with a fresh patch from history.revive. A starts from B's new run because the handoff at B's cue skipped the still-live A, packVoice falls back to the current run, and the intervening release was filed under B.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/phase.ts
- size: design
- cause: the patch handoff archives only voices that have already departed
- confidence: sure

## Projecting a paged voice can overwrite a later retired voice's motion run
- where: src/engine/voice/gone/revive.ts:396 (reviveVoice)
- scenario: Cue described motion voice A and probe a subject, retire A, then cue B using the same patch and set the subject to a different value. Retire B and advance just far enough to page A while B stays in memory. Have history.revive return the shared patch, prepare A's lifetime and project into it, then project into B's lifetime. B has cleared motion.owner but is still represented by motion.pagedBy and ownerId. A's installation reuses the patch and overwrites B's run, so the second projection reads A's state where it should show B's.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the ownership check ignores a retired patch's history owner
- confidence: sure

## A handle clock write can throw after revival from an immutable store
- where: src/engine/voice/gone/revive.ts:417 (reviveVoice)
- scenario: Using the immutable-store fixture in test/engine/history/revive.test.ts, change a described voice's rate once, then fade it out and let it page. Prepare and seek to a frame after the rate change and before the fade, then change the revived handle's rate again. The restored control has the full saved stint count so stintsBy keeps the frozen array from the store. The clock write replaces an entry in that array in leaving() and throws instead of changing rate.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the restored stint array aliases the store's frozen array
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 4 findings, files read: 1 -->
