## A new wire subscriber can see the previous subject's voice weights
- where: packages/panel/src/wire.ts:88 (wireSource keep)
- scenario: Use the panel over a MessagePort, pick subject A, then switch to B on the same mix. Subscribe another panel after the port delivers B's picked event but before it delivers the following voices event. The existing panel clears A's weights on the pick. The new subscriber gets B's pick followed by the cached voices with A's weights and shows those as B's until the fresh voices arrive. The replay should retain the voice list with unknown weights, matching the existing panel.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject changes invalidate cached samples but leave cached voice weights
- confidence: sure

## The older-engine mark fallback misses marks on the returning side of a ramp
- where: packages/panel/src/marks.ts:73 (listed)
- scenario: Use the compatibility path for an engine without Watched.marks. At mix and host time 0, ramp from +1 to -1 over 400 seconds with history, and announce a mark at host time 380 seconds. The mix first crosses the plot's +30 second boundary on the way to its +50 second peak, then reaches the announced mark at mix time +19 seconds on the way back. The fallback ends its host query at the first crossing, so it loses the mark even though the mark sits inside the plotted window.
- evidence: read
- severity: low
- fix:
- size: function
- cause: first crossing treated as the end of a nonmonotonic clock window
- confidence: sure

## The older-engine mark fallback plots announcements after reverse playback has stopped
- where: packages/panel/src/marks.ts:73 (listed)
- scenario: Use the compatibility path for an engine without Watched.marks. Keep tape history from time 0, sync at 1000 ms, set rate to -1, and announce for host time 2500 ms. The clock will stop at its history floor at host time 2000 ms. The fallback queries through infinity because the clock never reaches its upper mix-time bound. It maps the later announcement to the floor, which mix.time returns after stopping, and plots it at 0. The engine's placement query omits announcements after the clock stops.
- evidence: read
- severity: low
- fix:
- size: function
- cause: host bound omits the reverse history floor
- confidence: sure

## A buffered hello can leave a failed server listening on the wire
- where: packages/panel/src/wire.ts:209 (serve)
- scenario: A wire adapter buffers the panel's hello until the page registers a listener. Its listen adds the listener and synchronously delivers the buffered hello before returning the cleanup. If the first snapshot send throws because the channel has disconnected, serve closes while stop is still undefined, then rethrows through listen. The registered handler remains on the adapter and the caller receives no cleanup. A failed startup should release the listener as it does when the first snapshot send fails after registration.
- evidence: read
- severity: low
- fix:
- size: function
- cause: buffered input is handled before the listener cleanup is available
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 4 findings, files read: 6 -->
