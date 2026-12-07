## Dropped subjects still count toward a sharing voice’s fade-at-rest threshold
- where: src/engine/voice/records/everyone.ts:218 (unsight)
- scenario: Before a sharing voice outgrows sharing, probe A and B, drop B, and fade the voice at rest with no deadline. Releasing B clears its sight bit while leaving seen at two. A can settle and increment restedCount only once, so the fade never retires even though every remaining subject is at rest. Dropping and reprobing the same subject also inflates the threshold.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts, src/engine/mix/hosts.ts, src/engine/voice/fade.ts
- size: function
- cause: releasing a sighted slot clears its data without removing its count
- confidence: sure

## Dropping a subject retains its record indefinitely while a staggered voice clock is paused
- where: src/engine/voice/records/held.ts:276 (waits)
- scenario: On a long-lived paused voice with a positive stagger and a patch state factory, repeatedly probe and drop subjects whose stagger has not elapsed. Each probe puts the new record in voice.early. Drop deletes the store entry, but pruning keeps every dropped record with a future origin. The paused clock can leave those origins at Infinity, so the records and their patch state grow with the number of drops instead of the number of retained subjects.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts, src/engine/voice/fade.ts
- size: function
- cause: early records are retired only by their origin, without checking whether they were removed
- confidence: sure

## A same-frame touch gives a sharing patch the wrong dt
- where: src/engine/voice/records/everyone.ts:138 (open)
- scenario: Cue a stateless function patch that returns setting.dt on a sum channel, sync to 0, 100, and 116, and probe A each time. Call touch(A) and probe A again at 116. The repeated call gets 116 ms from the origin instead of the 16 ms gap used by the first call at 116 and retained when sharing is disabled.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts
- size: function
- cause: the per-slot snapshot omits stepped, which prime leaves alone on a same-time reread
- confidence: sure

## Reading backward rechecks a cached target rejection
- where: src/engine/voice/records/chain.ts:166 (heldAt)
- scenario: Enable history, cue a looping voice with target closing over an eligibility flag, and probe A while the flag is false. Later set the flag true and project back to a frame after A was first rejected. The cached negative record goes through aimsAt, which reruns target even though A never faded out. If the predicate now returns true, the backward read discards the cached rejection and can render a voice that never reached A. The target contract keeps the first answer.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts, src/engine/voice/records/held.ts
- size: function
- cause: cached target rejections and negative records caused by parting are treated alike
- confidence: sure

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 4 findings, files read: 6 -->
