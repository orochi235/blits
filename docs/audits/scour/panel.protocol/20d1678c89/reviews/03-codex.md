## Disposing from a subscriber delivers teardown events ahead of the current event
- where: packages/panel/src/delivery.ts:91 (Delivery.end)
- scenario: Two agent subscribers are listening and the first disposes the agent from an arming-on callback. Disposal queues arming-off and calls end, which drains recursively and marks both subscribers dead. The second subscriber receives arming-off without receiving the arming-on event that was already being delivered. The current event should finish reaching its recipients before the teardown events.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recursive drain during teardown
- confidence: sure

## A reentrant wire subscription survives a throw from its initial replay
- where: packages/panel/src/wire.ts:102 (wireSource)
- scenario: On a synchronous joined wire, an existing listener installs a second listener from a circles event. The second listener throws on its first cached event. The replay waits until the outer event finishes, so subscribe has already cleared opening. The error is reported in a microtask, but the failed listener also receives the remaining cached events and every later broadcast. It should be removed after the first snapshot error, as a deferred agent subscription is.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot failure handling depends on subscribe's call stack
- confidence: sure

## A subscriber that fails during the DevTools handshake remains registered
- where: packages/panel/src/wire.ts:154 (wireSource)
- scenario: The first listener opens a wireSource backed by the extension's asynchronous Chrome port and throws on its first snapshot event. The hello response arrives after subscribe returns, so every initial event is treated as a broadcast and the broken listener is kept. Its first error can only surface asynchronously on this transport, but the failed opening listener should still be removed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: wire handshake has no snapshot boundary
- confidence: sure

## Older watched mixes omit marks reached during a slow ramp to zero
- where: packages/panel/src/marks.ts:77 (listed)
- scenario: Use the supported Watched shape without the optional marks method on a clock at 0.1 ramping to zero over 100 seconds, with an announcement 40 seconds ahead on the host clock. The announcement is reached at mix time 3200, but when(now + 30000) is infinite and the fallback ends its query at the current host timestamp. The announcement should show inside the plotted range, as it does with Watched.marks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unreachable upper bound truncates the host query at now
- confidence: sure

## Arm ownership cannot distinguish panels on separate connections
- where: packages/panel/src/protocol.ts:134 (Command)
- scenario: Connect two Panel instances to the same agent through separate served wires. Each source starts its own arm sequence, so both panels can arm with seq 1. The second arm takes over, but the first panel still considers itself the owner because arming-on cannot identify the sender. Closing the first panel then sends an unconditional arm-off and cancels the second panel's pick. The current owner's arm should survive cleanup from the previous owner.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/ui/Panel.tsx
- size: design
- cause: arm commands and acknowledgments lack viewer identity
- confidence: sure

## Files read
packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 5 findings, files read: 6 -->
