## A ticker calls the documented next method without its receiver
- where: src/types/ticker.ts:15 (Ticked.next)
- scenario: Pass a live transport with a sampling grid to ticker.add. Its next method reads transport state through this, but nextOf extracts and calls the method without its receiver. The ticker rethrows the resulting TypeError in a microtask and treats the transport as needing every frame instead of sleeping between grid boundaries.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: unbound method call
- confidence: sure

## A frame cap can admit consecutive display frames closer than its interval
- where: src/types/ticker.ts:25 (TickerOptions.fps)
- scenario: Use fps: 60 on a 90 Hz display. After syncing at 0 and 22.22 ms, the internal last grid line is 16.67 ms, so the display frame at 33.33 ms syncs too. Those consecutive syncs are only 11.11 ms apart, although the option says it skips a frame that arrives sooner than the cap's interval.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: cap compares against a synthetic grid line instead of the last sync
- confidence: sure

## The same kind factory type advertises a duration ordinary cues reject
- where: src/types/show.ts:157 (KindVoice)
- scenario: Write a reusable factory returning a patch with duration: 300 for an arc piece, then use that same factory as a standalone kind cue. Both uses typecheck against Kind, but voicesOf throws for the standalone cue. A kind that provides a default arc duration needs a way to distinguish its contexts when constructing its return value.
- evidence: read
- severity: low
- fix: src/show.ts
- size: design
- cause: shared factory input and output types for distinct cue contexts
- confidence: sure

## An inert second mix can keep after callbacks firing during a hold
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Add an active ungridded mix first, then an inert mix, and take a hold. Let one frame run so the due scan stops at the first mix and leaves the second without a due entry. Remove the first mix between frames. On the next held frame the remaining mix is inert and nothing woke, but the draw check substitutes the current timestamp for its missing due entry and calls after.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: due-time cache only refreshed for a prefix of the mixes
- confidence: likely

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
