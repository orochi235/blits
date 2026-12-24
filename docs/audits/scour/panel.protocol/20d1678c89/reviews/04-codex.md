## Disposing from a subscriber interrupts the current broadcast
- where: packages/panel/src/delivery.ts:89 (Delivery.end)
- scenario: Two subscribers watch an agent. While handling a circles-on event, the first calls the agent's public dispose method. Disposal queues its cleanup events and calls end, which recursively drains them and marks both subscribers dead. The second subscriber misses the circles-on event already being delivered and can see the cleanup events first. Delivery promises to finish an event's broadcast before delivering the next event.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: design
- cause: recursive drain and subscriber teardown during a broadcast
- confidence: sure

## The older-engine marks fallback drops upcoming marks in reverse playback
- where: packages/panel/src/marks.ts:71 (listed)
- scenario: Use the supported watcher without Watched.marks, as in the compatibility test. At mix time 1000, run at rate -1 and announce a mark ten host milliseconds ahead. The mark will land at mix time 990, inside a 1000 ms lookback. The fallback asks when the clock will reach 31000, gets infinity, and ends its host query at the current timestamp. It therefore leaves out the upcoming mark that the current-engine path shows.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: host query assumes the upper mix-time edge is the last edge reached
- confidence: sure

## Failed refreshes can leave an unreachable upstream subscription
- where: packages/panel/src/wire.ts:198 (serve)
- scenario: Use the synchronous Source in the wire test for a snapshot that cannot be sent. Its subscribe registers the callback before invoking it and returns cleanup afterward. When wire.send throws during a refresh, subscribe exits before returning that cleanup. The epoch prevents further sends but the callback stays in the source's Set. Repeated failed refreshes accumulate registrations, and closing serve cannot remove them. The send error can be reported after the synchronous subscribe has returned its cleanup.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous snapshot send throws before registration returns cleanup
- confidence: sure

## Cached wire replay drops samples without a picked event
- where: packages/panel/src/wire.ts:92 (wireSource state)
- scenario: A Source supplying a fixed subject can send a reset samples event with a frame such as { now: 100, values: { x: 1 }, weights: {}, read: false }. The Event and Source contracts allow that stream without a picked event. The first wire subscriber receives the frame and the wire caches it. A second subscriber gets no frame because replay only inserts the sample event when a picked event is cached. It should get the cached frames when it subscribes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sample replay depends on an optional companion event
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 4 findings, files read: 6 -->
