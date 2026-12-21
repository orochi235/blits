## A failed relink retains records after their voices are removed
- where: src/engine/voice/records/chain.ts:66 (relink)
- scenario: Cue several general voices whose state initializers succeed, then one whose initializer throws. Probe a subject and catch the error, then drop the voices. The failed relink wrote successful records into `linkHeld` and, on a full relink, voices into `linkVoices`. The finally block rewinds only the cursor. Those entries still strongly retain the detached voices and their state, and successful relinks with shorter chains leave the abandoned tail untouched. This also affects incremental relinks when a later initializer throws after `Steps.patch` has staged earlier records.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cursor rewind without clearing abandoned scratch entries
- confidence: sure

## A nested probe can discard the outer subject's kept state
- where: src/engine/voice/records/everyone.ts:289 (unshare)
- scenario: Use lanes and a sharing function patch on a custom channel with a rest so the patch runs in the general fold. When called for A, have the patch probe B, then increment a counter obtained with `setting.keep`. When called for B, have it call `setting.keep` without another probe. B's nested call ends sharing and installs its borrowed record. The outer call resumes with its original record, where A's keep writes the counter. A's original record was never installed for A, and the already-unshared fold does not save it. On the next frame A initializes the counter again instead of continuing from its first call.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/contribution.ts
- size: design
- cause: unsharing adopts only the innermost record while an outer subject still writes to its borrowed record
- confidence: sure

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 2 findings, files read: 4 -->
