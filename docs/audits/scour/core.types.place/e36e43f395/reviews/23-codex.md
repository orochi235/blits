## A ticker driven by injected animation frames can sleep against the wrong clock
- where: src/types/ticker.ts:43 (TickerOptions.raf)
- scenario: A test supplies a queued animation-frame driver, fires its first frame at 0, and adds a mix whose next grid boundary is 1000 ms away. With no `now` override, sync and `next` use the injected frame timestamps, but the sleep timer subtracts the real `performance.now()` from that boundary. The ticker can wait in real time while the scripted clock is ready to deliver a frame, or keep requesting early frames when the real clock is already beyond the scripted boundary. An injected frame clock needs a matching sleep clock or a documented requirement to supply one.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: sleeping and syncing use different clock origins
- confidence: sure

## Timing documents subject-filtered playback bounds as voice-wide
- where: src/types/timing.ts:71 (Timing.plays)
- scenario: Cue a 100 ms patch on two named subjects with staggers of 0 and 50 ms. Default timing reports passes through 150 ms after the start. Asking with `{ subjects: [first] }` reports passes through 100 ms, so a caller using the documented voice-wide bound stops drawing 50 ms early. The timing tests expect subject-scoped bounds, and the public documentation needs to describe that scope.
- evidence: read
- severity: medium
- fix: docs/schema.html
- size: line
- cause: aggregate timing documentation omits the subject filter
- confidence: sure

## Preparing a resident frame can load the store when a paged frame shares its time
- where: src/types/transport.ts:85 (Transport.prepare)
- scenario: Keep a mix paused at one mix time while recording enough frames for the store to receive earlier frames at that same time. Call `prepare({ frame: transport.seq })` for the latest, still-resident frame. The implementation finds it in memory, but compares its time strictly against the newest paged frame's time and calls the store anyway. A store outage can therefore reject preparation for a frame already in memory, where the API promises no load.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: residency check loses the requested frame number
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 6 -->
