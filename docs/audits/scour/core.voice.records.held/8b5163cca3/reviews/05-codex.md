## Paused motion meetings retain every distinct dropped subject after its frame expires
- where: src/engine/voice/records/held.ts:203 (sweepMeetings), src/engine/voice/records/held.ts:216 (trimMeetings)
- scenario: With a 50 ms history tape and a spring voice staggered by 500 ms, advance to 10 ms, set the mix rate to zero, then sync at successive host timestamps and probe and drop a different subject each time. The history keeps a frame before the pause but expires frames inside the pause. The meeting log keeps growing because trimming checks only the oldest frame and sweeping only removes repeated entries for the same subject. Expired entries should not remain in the live log indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: function
- cause: oldest-frame cutoff misses expired frames inside a pause
- confidence: sure

## A failed first probe consumes the stagger answer for a replayed meeting
- where: src/engine/voice/records/held.ts:100 (held)
- scenario: Record a stateful voice first meeting a subject with a 100 ms stagger, then seek to the frame before that meeting. On the next probe, let the patch's state initializer throw once. Retry the probe with the initializer working. The failed probe already took the saved 100 ms answer and logged it as given, but installed no record. The retry can ask the stagger callback again and use its current answer, such as 200 ms after a host setting changed. It should still use the saved answer for the meeting that never completed.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts, src/engine/voice/stagger/staggers.ts
- size: design
- cause: replay journal commits before record initialization succeeds
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 2 findings, files read: 2 -->
