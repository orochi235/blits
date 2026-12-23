## Dropping distinct motion subjects while paused retains every subject in the meeting log
- where: src/engine/voice/records/held.ts:196 (sweepMeetings)
- scenario: Keep a mix with history paused at rate 0 after advancing its clock. Repeatedly probe a new object through a motion voice before its stagger has elapsed, drop the object, release the host reference, and sync. Each drop moves the object from met to metRead. The same-time frame cap ages out the intervening frames, but sweepMeetings always keeps the newest leaving for each object and trimMeetings only looks at the oldest retained sequence. The log therefore keeps every dropped object strongly reachable for the duration of the pause, despite bounded frame history.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: strong subject references in a log compacted only by repeated identity or front-of-history expiry
- confidence: sure

## Waiting records outlive collected object subjects while the clock is held
- where: src/engine/voice/records/held.ts:386 (listEarly)
- scenario: Pause a mix with a looping stateful patch whose stagger is 500 ms, then probe transient object subjects without keeping them. The per-subject store is weak, but every probe puts its new record and patch state into voice.early. The objects can be collected while their records stay; unearly only removes records whose origin has passed, so replacing objects throughout the pause grows retained patch state without bound.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/fade.ts, src/engine/history/seek/seek.ts
- size: design
- cause: the early-origin index owns records independently of their weak subject keys
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 2 findings, files read: 2 -->
