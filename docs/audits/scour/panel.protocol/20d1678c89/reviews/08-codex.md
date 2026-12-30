## The legacy mark path shows announcements beyond the reverse history floor
- where: packages/panel/src/marks.ts:61 (hostEnd)
- scenario: Use an older watched mix without Watched.marks, retain history from mix time 0, sync to 1000 ms and set rate to -1. Announce a mark for host time 2500 while still at host time 1000. The mix reaches its history floor at host time 2000 and never passes the announcement, but hostEnd returns Infinity and listed maps the announcement to mix time 0. The panel should leave it out, as marksWithin does with restsBefore.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the fallback bounds future marks by rate and ramp without accounting for the reverse history floor
- confidence: sure

## The legacy mark path drops marks on the return leg of a rate ramp
- where: packages/panel/src/marks.ts:61 (hostEnd)
- scenario: On a history-enabled mix at time zero, ramp from 1 to -1 over 160000 ms. The mix first reaches the 30000 ms plot ceiling at host time 40000, peaks at 40000 ms and returns to 30000 at host time 120000. An announcement at host time 130000 belongs at mix time 24375, but the fallback stops its host query at 40000. The current Watched.marks path includes the announcement.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the first arrival at the upper mix-time bound is treated as the last
- confidence: sure

## The legacy mark path shifts voice marks already passed before a reversal
- where: packages/panel/src/marks.ts:74 (listed)
- scenario: On a recorded mix running at rate 1, cue a voice with a mark at mix time 980, sync to 1000, reverse at rate -1 and sync to host time 1100. The mark is still at mix time 980. marks returns its original host timestamp, as documented for a voice mark the mix is running back from. The legacy path reinterprets that timestamp through mix.time with the offset moved by the reverse sync, so it places the mark at mix time 780 instead.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: the fallback converts historical timestamps using the current host offset
- confidence: sure

## A late wire subscriber can see the previous subject's voice weights
- where: packages/panel/src/wire.ts:87 (keep)
- scenario: Pick subject B in the same mix after a voice has reported its weight on A. An existing wire listener subscribes a second listener from the picked event, before the agent's new voices event arrives. The existing panel clears weights on the pick, but the new listener's replay pairs B with the cached voice weights for A. A Source that only sends picked at that point, as the wire replay test does, can leave the stale weights there indefinitely.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the cache resets samples but keeps subject-specific voice readings when the subject changes
- confidence: sure

## A command issued while building a snapshot can be overwritten by the rest of that snapshot
- where: packages/panel/src/delivery.ts:112 (Delivery.subscribe)
- scenario: With mix A selected, its subject label callback sends a one-shot mix command selecting B while a viewer subscribes. The initial picked event for A has already been queued. The nested command queues B's pick and subjects, then the outer snapshot queues the subjects it just labeled for A. The viewer ends up with B selected and A's subject list, so selecting a subject from that list can fail. It should see B's subjects after the command.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: design
- cause: snapshot construction can reenter commands and interleave their events with snapshot fragments
- confidence: sure

## A subscription whose snapshot throws can still call its listener during reentrant disposal
- where: packages/panel/src/delivery.ts:140 (Delivery.end)
- scenario: Keep picking armed, then subscribe while the selected mix's labelOf callback disposes the agent and throws. dispose drops the queued snapshot, queues arming off and calls end. end immediately drains despite the open subscribe unit, so the new listener receives arming off before subscribe catches the label error and removes it. A listener whose snapshot could not be made should receive no events.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: end bypasses the open subscription unit before snapshot failure cleanup can run
- confidence: sure

## The wire treats a deferred agent snapshot as live events
- where: packages/panel/src/wire.ts:186 (serve)
- scenario: With a synchronous joined wire and no current wire viewer, make the first wire subscription from a direct agent listener handling a circles event. The hello reaches serve during the agent's delivery drain. The agent queues its snapshot until the event finishes, so subscribe returns before sending any of it. serve then sends the whole snapshot without opening, and a wire listener that throws on its first snapshot event remains subscribed and receives later events. A first snapshot from the current agent should refuse that listener even when delivery has to wait.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/delivery.ts, packages/panel/src/agent.ts
- size: design
- cause: the wire infers snapshot provenance from the duration of the subscribe call
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 7 findings, files read: 6 -->
