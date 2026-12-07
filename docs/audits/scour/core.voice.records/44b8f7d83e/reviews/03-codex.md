## Dropped subjects leave their waiting records in the voice
- where: src/engine/voice/records/held.ts:287 (waits)
- scenario: Keep a long-lived staggered voice paused before a subject's delay, then probe and drop successive subjects. Each drop deletes the subject's stored record, but the early list still retains it and its patch state. Since the origins are still in the future, pruning keeps every dropped record and repeated drops grow the list indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: waiting list retains removed records
- confidence: sure

## Dropping a subject counted during sharing can prevent an at-rest fade from settling
- where: src/engine/voice/records/everyone.ts:218 (unsight)
- scenario: Probe two subjects while a voice shares, then drop one before switching the voice to a fade at rest. The release clears the dropped subject's sight bit without removing its count from seen. After the remaining subject reaches rest, restedCount stays below seen and the fade waits for its deadline. Without a deadline, it never settles.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/voice/fade.ts
- size: function
- cause: releasing a sight bit leaves its count
- confidence: sure

## A same-frame touch gives a sharing patch a gap measured from cue time
- where: src/engine/voice/records/everyone.ts:143 (open)
- scenario: With lanes enabled, run a sharing function patch that reads setting.dt through several frames, then touch its subject and probe again at the current timestamp. Restamp invalidates the cached delta but preserves the current probe time. Open resets stepped to the voice origin, and prime does not update it because probed equals now. The reread gets the whole time since the voice started instead of the gap used on the first read of that frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared stamps omit the last step time
- confidence: sure

## Projecting backward can rerun a target predicate whose rejection was already cached
- where: src/engine/voice/records/chain.ts:173 (heldAt)
- scenario: Probe a subject rejected by a target predicate, then project back while the voice was live, with the subject still in the mix. Recall passes the cached negative record to heldAt, which calls the predicate again even without a subject fade. A predicate that consults host state can now return true, discard the rejection, and let the projection render a voice the subject never reached. Even a stable answer causes an extra call despite the target contract.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached target rejection mistaken for a completed fade
- confidence: sure

## Rebuilding a waiting record repeatedly adds duplicate entries to the early list
- where: src/engine/voice/records/held.ts:287 (waits)
- scenario: With a stateful staggered voice paused before a subject's delay, alternate handle seeks to times below that delay and probes of the subject. Each probe rebuilds the same record and registers it again before checking whether it can play. Every copy of the entry survives pruning because the origin remains ahead, so one subject can grow the list and the cost of subsequent clock changes indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: waiting registration is not idempotent
- confidence: sure

## Unsharing can discard the state from a lane's first call to a subject
- where: src/engine/voice/records/everyone.ts:250 (unshare)
- scenario: In one frame, probe subject A, cue a sharing function voice on a channel that another voice keeps off lanes, and probe subject B. Both subjects were probed, but only B's chain has seen the sharing voice. When the channel becomes eligible for lanes, placeAll can place both slots before A's chain sees the new voice. If the patch then calls setting.keep for A, unshare refuses to save the active record because A's sight bit is clear. The next read initializes A's state again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: function
- cause: chain sight used as a prerequisite for preserving lane state
- confidence: likely

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 6 findings, files read: 6 -->
