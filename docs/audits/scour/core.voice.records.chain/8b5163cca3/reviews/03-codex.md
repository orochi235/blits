## A throwing first-sight callback leaves earlier records and voices in relink scratch
- where: src/engine/voice/records/chain.ts:68 (relink)
- scenario: Probe a fresh object subject with two general voices where the first keeps per-subject state and the second throws from its target. End the first voice and drop the subject after catching the exception. The aborted relink stores the first voice and record in the mix's scratch arrays, where later relinks with no contributing voices never clear them. The same rollback leaves the staged record in scratch when the subject already had a chain and Steps.patch was adding both voices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exception cleanup restores scratch cursor only
- confidence: sure

## A target callback probing its own subject can count that subject twice
- where: src/engine/voice/records/chain.ts:37 (relink)
- scenario: In a lanes mix, cue a looping tween whose target probes the current subject once and then returns true. Probe one subject, then arm the nested probe for a second subject. The nested relink returns the provisional head, but linked still lets lanes meet the subject and ask for the in-progress record. Both reads create and count a record for the second subject. The voice sees three subjects where it should see two, which can leave a fade at rest waiting for an extra subject. The expected-failure test in test/callbacks.test.ts pins this sequence.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/voice/records/held.ts
- size: function
- cause: reentrant chain guard does not guard lane first sight
- confidence: sure

## A nested probe can strand the outer patch's kept state on a retired shared record
- where: src/engine/voice/records/everyone.ts:277 (unshare)
- scenario: With lanes enabled, keep a stateless patch off the lanes by also playing a stateful voice on the same channel. The stateless patch starts on the shared-record path. While reading A, have it probe B, where the same patch calls setting.keep for the first time. B borrows a clone and unshare installs that clone as B's record. Back in A, the probe restores A's setting and the patch calls setting.keep to create A's own counter. That write lands on the retired template. The next probe of A makes a new record and initializes the counter again instead of using A's kept state.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/mix/hosts.ts
- size: design
- cause: unsharing hands off the innermost borrow only
- confidence: sure

## Files read
src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts
<!-- done: 3 findings, files read: 4 -->
