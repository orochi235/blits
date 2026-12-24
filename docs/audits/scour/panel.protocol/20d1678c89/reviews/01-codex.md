## Disposing from a subscriber delivers teardown events out of order and skips the current event for other subscribers
- where: packages/panel/src/delivery.ts:89 (Delivery.end)
- scenario: Register A and B, then have A call the agent's dispose when it receives an ordinary update. End drains the teardown events recursively while A is still handling the update and B is still waiting for it. End then marks B dead, so B can receive teardown events yet never receive the update that triggered disposal. Finish delivering the current event before delivering teardown events and retiring the subscribers.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: recursive drain during subscriber notification
- confidence: sure

## A failed snapshot still calls the subscriber with a partial initial state
- where: packages/panel/src/delivery.ts:68 (Delivery.subscribe)
- scenario: After picking a mix, subscribe while its app-provided label function throws during the snapshot's subject list. The agent has already queued mixes, pick, hold and other events. The unit's finally drains those events while the subscriber is still live, and only afterward does subscribe remove it and throw. A rejected subscription should discard the partial snapshot before invoking the callback, which can otherwise update a viewer or issue commands during the failed registration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot failure cleanup follows queue drain
- confidence: sure

## A wire subscriber that fails its deferred snapshot remains registered
- where: packages/panel/src/wire.ts:100 (wireSource)
- scenario: With a viewer already subscribed, have its circles listener register another listener that throws when initializing from cached state. Because a broadcast is in progress, the replay queues and the nested subscribe returns. By the time the callback throws, opening is false, so failed schedules the error but leaves the new listener registered. It receives the remaining replay and future updates despite failing initialization. Remove it on a snapshot failure regardless of whether the error can still be thrown from subscribe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot failure inferred from subscribe call timing
- confidence: sure

## The older-agent mark fallback hides marks reachable before a ramp stops
- where: packages/panel/src/marks.ts:71 (listed)
- scenario: Inspect a mix from a blits version without Watched.marks. At rate 1, ramp down to zero over two seconds with a voice mark 500 mix milliseconds ahead. The clock can reach the mark before it stops, but cannot reach the 30-second upper bound. The fallback treats the infinite upper crossing as a reason to stop querying at the current host timestamp, dropping the reachable mark. Query through the ramp's stopping point so the reachable mark is shown.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unreachable window end treated as immediate stop
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 4 findings, files read: 6 -->
