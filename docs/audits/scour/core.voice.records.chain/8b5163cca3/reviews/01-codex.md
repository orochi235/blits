## Failed relinks retain records and voices after teardown
- where: src/engine/voice/records/chain.ts:66 (relink)
- scenario: Cue two live voices and probe a new subject that the first voice reaches and whose second voice's target throws. The first voice and its record were already written to linkVoices and linkHeld. Catch the error, drop the subject, cancel the voices, and keep the mix idle or probe with fewer voices. The scratch entries still hold the old voice and record because the failure path only resets linkTop. The aborted relink should release its scratch references.
- evidence: read
- severity: low
- fix: src/engine/voice/records/relink.ts
- size: function
- cause: scratch cursor reset without clearing references
- confidence: sure

## A nested probe can discard the outer subject's newly kept state
- where: src/engine/voice/records/everyone.ts:277 (unshare)
- scenario: Use a custom additive channel with a rest and lanes enabled so a stateless patch can share on the general fold path. On its first call for A, have the patch probe B, then return the incremented value of a counter from setting.keep. For B, increment its own counter without probing. B's keep unshares the voice and installs B's borrowed record. A resumes with its original borrowed record, but the voice is already unshared, so A's keep never installs that record for A. On the next frame A starts at 1 again instead of reaching 2.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/contribution.ts
- size: design
- cause: unsharing adopts only the innermost borrowed record
- confidence: sure

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 2 findings, files read: 4 -->
