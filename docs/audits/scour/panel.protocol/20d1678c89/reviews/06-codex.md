## The legacy marks path shows announcements made for after a reversing clock has stopped
- where: packages/panel/src/marks.ts:73 (listed)
- scenario: Open a mix with history from an older engine without Watched.marks, rewind toward its history floor, and announce a mark at a host timestamp well after the floor will be reached. With the floor inside the plot window, hostEnd returns Infinity because the clock never reaches the upper edge and its negative rate is nonzero. mix.time maps the late announcement to the floor and the filter retains it, although the clock never plays that announcement. The current engine's marksWithin excludes it through restsBefore.
- evidence: read
- severity: medium
- fix: packages/panel/src/marks.ts
- size: function
- cause: host cutoff ignores the rewind floor
- confidence: sure

## The legacy marks path drops marks on the return leg of a turning ramp
- where: packages/panel/src/marks.ts:73 (listed)
- scenario: On an older engine without Watched.marks, start a mix with history at mix time 0 and ramp from rate 1 to -1 over 160 seconds. Announce a mark at host time 130 seconds, when the mix will read 24.375 seconds after turning at mix time 40 seconds. That mark is inside the plot's 30-second lookahead, but hostEnd cuts the host-time range at the first crossing of mix time 30 seconds, at host time 40 seconds. The announcement on the return leg never reaches the mix-time filter.
- evidence: read
- severity: low
- fix: packages/panel/src/marks.ts
- size: function
- cause: first boundary crossing used as the last relevant timestamp
- confidence: sure

## A refresh requested by an opening callback can keep that callback registered after it throws
- where: packages/panel/src/delivery.ts:67 (Delivery.renew)
- scenario: On a synchronous wire, a first subscriber receives its initial mixes event, requests refresh from that callback, then throws. tell has already set heard, so renew immediately clears opening even though the renewal and its state are still queued behind this event. refuseOpening schedules the original error for a microtask and leaves the subscriber registered. This throw came from its first snapshot and should remove it and escape the still-running subscribe call.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts
- size: function
- cause: renewal changes failure handling before its queued event is delivered
- confidence: sure

## A command raised while building a snapshot can deliver stale state after the command's events
- where: packages/panel/src/delivery.ts:107 (Delivery.subscribe)
- scenario: A new subscriber opens while mix A is picked. The app's labelOf for one of A's subjects sends a command selecting mix B, a reentry pickMix already accounts for when computing labels. Delivery has already registered the new subscriber, so it queues B's picked, subjects and marks midway through the new subscriber's snapshot. The outer subjectList then returns A's labels and the outer snapshot queues those and A's marks after B's events. The subscriber now shows B with A's subjects and marks.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts, packages/panel/src/agent.ts
- size: design
- cause: snapshot and reentrant changes share the same queue during snapshot construction
- confidence: sure

## A later subscriber can be replayed the previous subject's voice weights under the new pick
- where: packages/panel/src/wire.ts:90 (wireSource keep)
- scenario: Pick subject B after observing a voice at nonzero weight on subject A. Have an existing listener add another subscriber when it receives the picked event for B, before the agent's subsequent voices event crosses the wire. The existing panel invalidates A's weights on the picked event, but the new subscriber receives that same pick followed by cached voices with A's weights. While it waits for the new voices event, the same source reports different weights for B depending on when the listener attached.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: same-mix subject change invalidates samples but leaves cached weights intact
- confidence: sure

## A buffered hello can leave the wire listener registered if its first snapshot fails
- where: packages/panel/src/wire.ts:208 (serve)
- scenario: A Wire buffers packets before listen and drains them synchronously when a listener registers. A hello was buffered while connecting, and the link disconnects before the reply can be sent. The snapshot send fails inside the registration callback, where close has no stop function yet. The error escapes listen before serve receives its disposer and the registered callback stays attached to the Wire.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: initial message handling can throw before listener cleanup is acquired
- confidence: sure

## A paged-out announcement hides the cancellation of an unrelated cue
- where: packages/panel/src/marks.ts:49 (unplayedOf)
- scenario: With store-backed history, let an old host announcement page out, then cue a recent future voice and cancel it before it begins. The current window still contains the canceled voice and its end. The all-history mix.marks query throws HistoryMiss for the unrelated announcement, so the panel clears every cancellation classification and draws the recent cue as a voice that began before the window. The voice's own history is still resident. The decision to omit unplayed when the needed voice history is paged out does not apply to that announcement.
- evidence: read
- severity: low
- fix: packages/panel/src/marks.ts, src/engine/marks/listed.ts
- size: design
- cause: cancellation detection makes a combined voice and announcement query
- confidence: sure

## An update already in flight can disable opening error handling before the hello is answered
- where: packages/panel/src/wire.ts:105 (wireSource hear)
- scenario: On a delayed wire, serve is already subscribed and a routine hold update is on its way when the first panel subscriber sends hello. The subscriber handles that hold update successfully, then throws while handling mixes in the flagged hello snapshot. The ordinary update predates the snapshot but clears opening, so the subscriber stays registered and receives the rest of the events. The documented opening failure rule should remove it.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts, packages/panel/src/delivery.ts
- size: design
- cause: ordinary traffic in flight is treated as newer than an outstanding hello
- confidence: sure

## A wire round trip loses the sign of zero in sample values
- where: packages/panel/src/wire.ts:21 (encode)
- scenario: A numeric pose channel rounds a small negative position with Math.round and produces -0. A subscriber on the page receives -0 through structuredClone, while one on the wire receives +0 because JSON.stringify normalizes it. A consumer inspecting that sample with Object.is, or taking its reciprocal, gets different results through the two documented Source transports.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: the number tag covers nonfinite numbers but misses signed zero
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 9 findings, files read: 6 -->
