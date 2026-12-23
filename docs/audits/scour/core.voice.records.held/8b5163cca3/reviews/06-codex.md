## A paused transport retains every distinct motion subject dropped during the pause
- where: src/engine/voice/records/held.ts:196 (sweepMeetings)
- scenario: With in-memory history, keep a staggered motion voice alive and pause the transport after it has recorded an earlier frame. Across successive host frames, probe newly created subjects whose stagger origins are still in the future, then drop them. Each drop removes the subject from the live motion and records a leaving. The paused frame window evicts old frames inside the pause, but the older frame prevents trimMeetings from touching these leavings. The sweep keeps the newest leaving for every distinct subject even when its entire lifetime fell between evicted frames. The log strongly retains all of those objects for as long as the pause lasts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: compaction requires a later leaving of the same subject
- confidence: sure

## A nested read in stagger can leave history with a different delay from the live record
- where: src/engine/voice/records/held.ts:101 (held)
- scenario: With history enabled, have a stagger callback probe its own subject once under a reentrancy guard. Return 20 ms from the inner invocation and 100 ms from the outer invocation. The inner read publishes the record using 20 ms. The outer delayOf still writes 100 ms into the stagger ledger for that same meeting before held discovers the published record and discards its own answer. History should record the delay of the meeting that actually stood.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: function
- cause: stagger ledger is written before resolving which meeting stands
- confidence: sure

## An unreachable stagger origin can pin earlier records after its subject is dropped
- where: src/engine/voice/records/held.ts:394 (listEarly)
- scenario: On a looping stateful voice decelerating to rate zero, probe one subject whose stagger runs out during the ramp and another whose stagger is beyond where the voice stops. The second record sets earlyUntil to Infinity. Drop that subject before the first origin passes. unrecord deletes the second record but leaves the cached deadline at Infinity while the finite-origin record remains. Subsequent visits still refuse to prune it, and the voice can keep the first subject's patch state alive through the early set even after the application releases the subject. The remaining record should be eligible for cleanup at its own origin.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: removing the maximum origin leaves the cached cleanup deadline unchanged
- confidence: sure

## A nested read in target can initialize the same patch state twice
- where: src/engine/voice/records/held.ts:102 (held)
- scenario: Use a stateful patch and a target predicate that probes the same subject once under a reentrancy guard, then returns true. The nested read installs the record and calls patch.state. The outer read calls freshOf and patch.state again before checking whether the nested read installed the record. A state factory that instruments initialization sees two calls for the one live meeting, and a failure in that redundant call can throw out of a probe even though its record was already initialized.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the record lookup happens after state initialization
- confidence: sure

## Files read
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 4 findings, files read: 2 -->
