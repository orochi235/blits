## A paused motion voice retains every distinct dropped subject after its history expires
- where: src/engine/voice/records/held.ts:196 (sweepMeetings)
- scenario: Use the paused staggered spring and 50 ms in-memory tape from test/held-keys.test.ts, but probe and drop a new object on each held sync → the transport evicts old numbered frames while metRead keeps a strong reference to every dropped object. The sweep requires a second removal of the same subject, and held sync does not call trimMeetings. Subjects whose removals precede all reachable cuts that could restore their meetings should be released.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: pruning only repeated removals of the same subject
- confidence: sure

## A nested target read can cause stagger to run again after the subject has already been met
- where: src/engine/voice/records/held.ts:100 (held)
- scenario: Extend the same-subject nested target probe in test/callbacks.test.ts with an unnamed subject's stagger callback and no history. The nested read publishes the reached record and calls stagger. Once the outer target returns, held calls stagger again before looking for that record. The second callback can throw and abort the outer probe even though the nested read already obtained a valid delay. The documented once-per-subject stagger should be reused.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: first-sighting recheck runs after subsequent callbacks
- confidence: sure

## A nested read from keyOf can count the same reached subject twice
- where: src/engine/voice/records/held.ts:130 (held)
- scenario: Use the same-subject nested lane probe pattern in test/callbacks.test.ts with a history store and put the one-shot nested probe in an object subject's keyOf callback, returning its stable ID both times. If the nested probe meets the subject, it publishes and counts the record during key lookup. The outer call then overwrites that record and increments seen again, leaving a fade at rest with a count higher than the number of subjects. The nested meeting should stand.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: key lookup can reenter after the last record check
- confidence: likely

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 3 findings, files read: 2 -->
