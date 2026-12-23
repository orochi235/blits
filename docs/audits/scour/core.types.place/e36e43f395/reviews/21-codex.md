## Removing an ungridded mix can trigger an after callback between grid boundaries
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Add an ungridded running mix first and a running mix on a 100 ms grid second. After the first frame at 0, remove the first mix before the queued frame at 16 ms. The ticker calls after at 16 ms even though the remaining mix's next boundary is 100 ms and removing the other mix did not wake the ticker. The callback should wait for a boundary.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: the due scan stops at the first mix that needs every frame, leaving no due time for the remaining mix
- confidence: sure

## Cancel leaves an exact-now booking scheduled while the outside clock is still held at its timestamp
- where: src/types/place.ts:257 (Booker.cancel)
- scenario: On a sync at host 0 an audio clock reads 0 and a hit at 0 is taken. The take schedules audio at that timestamp and returns a cancellation. Cancel the booker before the audio clock advances, as can happen while the context is suspended. Cancel skips the booking even though the outside clock has yet to pass its time. The booker's own playedBy check treats equality as still pending for bookings taken ahead.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: take marks a booking played at equality before cancellation can consult the outside clock
- confidence: sure

## A kind's layer name can redirect a show anchor away from its named cue
- where: src/types/show.ts:47 (CueBase.name)
- scenario: Play a cue named intro, then a layered cue named bridge whose factory names one layer intro. Place a third cue at { after: 'intro' }. The bridge layer keeps its name because playKind only strips names equal to bridge, so the last resolver sees that layer as the newer intro and follows its end. The anchor should follow the cue named intro.
- evidence: read
- severity: medium
- fix: src/show.ts, src/engine/time/resolve.ts
- size: design
- cause: factory layer names and public cue names share an anchor lookup namespace
- confidence: sure

## A dropped mix's announced mark still places voices on other mixes
- where: src/types/place.ts:37 (Query)
- scenario: On a shared transport, mix A announces ready on score scene at host 200 ms. Drop A before 200 ms while mix B stays on the transport, then cue a voice on B anchored to { with: { score: 'scene', name: 'ready' } }. Transport.marks omits ready because A is off the transport, but the query still finds the same announcement in the transport's announcement list and places the voice at 200 ms. A score query across the mixes on the transport should exclude A's announcement while A is dropped.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: anchor lookup skips the announcement origin membership check used by marks
- confidence: sure

## Files read
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
