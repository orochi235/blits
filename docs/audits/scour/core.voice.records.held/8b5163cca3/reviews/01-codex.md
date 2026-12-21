## Paged motion meetings lose the object-subject marker
- where: src/engine/voice/records/held.ts:193 (trimMeetings)
- scenario: With stored history and object subjects keyed by ID, read a staggered motion subject through its delay and let the landed check remove it from the waiting set. After that meeting pages out, drop the subject and let it be collected. Preparing and seeking back before the meeting was removed can put its string ID into the motion voice's waiting history as a subject. Collection should cause the meeting to be skipped.
- evidence: read
- severity: low
- fix: src/engine/history/unpage-voice.ts
- size: function
- cause: met pages omit the object-subject marker and restore resolves the bare key
- confidence: sure

## A long-lived patch retains expired early records after a stagger finishes
- where: src/engine/voice/records/held.ts:347 (waits)
- scenario: Probe a large batch of object subjects on an ongoing non-motion patch with stagger and per-subject state before their delays expire. Continue syncing and reading through the delays, then release the host's references to the subjects. The weak subject store can let go of those entries, but the voice's early set keeps the records and their state alive indefinitely if its clock stays unchanged and no new early subjects arrive. Once the origins pass, these records should no longer have a strong reference from the waiting set.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: pruning depends on another early insertion, a clock edit, or a motion landed check
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 2 findings, files read: 2 -->
