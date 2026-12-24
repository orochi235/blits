## Disposing from an event handler skips the event for later subscribers
- where: packages/panel/src/delivery.ts:89 (Delivery.end)
- scenario: Subscribe A and B to an agent, arm picking, then have A call dispose when it receives a circles update. End drains the teardown events recursively, then marks B dead before the original delivery reaches B. B can see the disarm before the circles update it should already have received, and never receives that update at all.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recursive drain and immediate subscriber invalidation
- confidence: sure

## Legacy mark projection drops announcements reached during a ramp to zero
- where: packages/panel/src/marks.ts:71 (listed)
- scenario: With an older Watched entry lacking marks, ramp from rate 0.1 to zero over 100 seconds and announce a mark 40 seconds into the ramp, as in the slow-ramp case in packages/panel/test/marks.test.ts. The mix never reaches the upper plot bound of 30,000 ms, so when(to) is infinite and the fallback stops reading at the current host timestamp. The mark at mix time 3,200 ms belongs in the plot but is omitted.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unreachable plot limit treated as an immediate stop
- confidence: sure

## A late wire subscriber can inherit the previous mix's marks
- where: packages/panel/src/wire.ts:78 (keep)
- scenario: Show a mix with marks over a wire, select a different mix, and mount another panel before that mix emits its first marks update. The first panel clears marks on the mix change. The new panel gets the new pick followed by the cached marks from the previous mix and plots them on the new mix's timeline.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: marks cache survives mix change
- confidence: sure

## A wire subscription opened inside another handler survives a failed initial replay
- where: packages/panel/src/wire.ts:101 (failed)
- scenario: With a wire panel connected, subscribe a second handler from the first handler's circles callback. If the second handler throws on its first replayed event, its replay ran after subscribe had cleared opening. The error goes to the microtask and the broken handler keeps receiving both the rest of the replay and subsequent updates. A snapshot failure should remove the registration even when the error must be reported later.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay lifetime tied to synchronous subscribe call
- confidence: sure

## Wire replay loses samples from a source that never emits a pick
- where: packages/panel/src/wire.ts:92 (state)
- scenario: Connect a Source that emits only samples for a fixed subject, using the declared Source interface. Its first viewer plots those samples. A second viewer gets no samples at subscription even though wireSource cached them, and its plot starts empty until the next update.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sample replay requires a cached picked event
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 5 findings, files read: 6 -->
