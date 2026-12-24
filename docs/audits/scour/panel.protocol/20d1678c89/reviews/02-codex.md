## Disposing from a subscriber skips the current event for later subscribers
- where: packages/panel/src/delivery.ts:89 (Delivery.end)
- scenario: Subscribe A and B in that order, arm picking, then issue a circles command. A calls agent.dispose() on the circles event. Disposal delivers its disarm event recursively and marks B dead before the outer delivery reaches B. B receives disarm but misses the circles event that preceded it. The current event should finish reaching its subscribers before teardown events are delivered.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: reentrant drain and subscriber retirement during fanout
- confidence: sure

## A nested wire subscriber survives a throw from its first snapshot
- where: packages/panel/src/wire.ts:101 (wireSource)
- scenario: In an existing subscriber's circles callback, subscribe a second listener whose first callback throws. Its replay must wait behind the circles fanout, so subscribe returns and clears opening first. The deferred replay reports the throw on a microtask but leaves that listener registered and calls it on later snapshot events and updates. A callback that fails its initial replay should be dropped, as it is for synchronous cached replay and deferred direct-agent snapshots.
- evidence: read
- severity: medium
- size: function
- cause: snapshot failure handling depends on whether subscribe is still on the stack
- confidence: sure

## A compatible older mix loses visible future marks while braking to a stop
- where: packages/panel/src/marks.ts:71 (listed)
- scenario: Inspect a mix from a release without Watched.marks. At rate 1, schedule an announcement 500 host ms ahead and ramp the mix to rate zero over 1,000 host ms. The announcement lands inside the plotted mix-time window while the mix is still moving, but mix.when(now + 30,000) is infinite. The fallback ends its host query at the current timestamp and omits the announcement.
- evidence: read
- severity: medium
- size: line
- cause: an unreachable window end is treated as an immediate stop
- confidence: sure

## A wire source can cache samples that it never replays
- where: packages/panel/src/wire.ts:92 (wireSource)
- scenario: Serve a typed Source for a fixed subject whose snapshot sends a samples event with reset true and one frame, and sends no picked event. The first subscriber sees the sample, but a second subscriber receives none even though the frame is in the cache. Source does not require a picked event as a prerequisite for sending samples, and wireSource promises the latest state to additional subscribers.
- evidence: read
- severity: low
- size: function
- cause: sample replay is attached exclusively to a cached pick
- confidence: sure

## A seek can specify a viewer while silently disabling its acknowledgment
- where: packages/panel/src/protocol.ts:132 (Command)
- scenario: A typed caller sends { kind: 'seek', to: 500, viewer: 'inspector' } expecting to recognize the result by its viewer. The seek runs but sends seekAck null because there is no seq. The command type should require seq when a viewer is supplied so this ignored option is rejected at compile time.
- evidence: read
- severity: low
- size: design
- cause: viewer and sequence are independently optional
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 5 findings, files read: 6 -->
