## Replay moves mixes inside a grid bucket that live sync leaves untouched
- where: src/engine/history/tape/tape.ts:336 (begin)
- scenario: Sync a gridded mix at 100 ms, then at 110 ms while both times sample the same grid boundary, and record a host call at 110 ms. Seek back and sync through that call. Live sync filters moves through `shows` when the transport clock advances, so a mix without landing work keeps its sampled frame. Replay moves every mix whenever the clock advances, running work such as the reduced-motion callback again and clearing the mix's frame and read state inside the same grid bucket.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: replay uses clock advance alone to select mixes to move
- confidence: sure

## Replay can place a cross-mix anchor against the previous pinned start
- where: src/engine/history/tape/tape.ts:336 (begin)
- scenario: On a shared transport, join a mix that will anchor a voice before the mix holding its pinned anchor. Record a pace change and then a host call in the next frame. When the frame is first synced, `moveEach` repins both mixes before either places its voices. When replay begins the frame for the host call, it moves the earlier mix first, so it can place the dependent voice before the anchor's new start is put in place.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts
- size: function
- cause: replay bypasses the shared repin pass
- confidence: likely

## A seek calls a listener after another listener unsubscribes it
- where: src/engine/history/tape/onseek.ts:43 (tell)
- scenario: Register a seek listener that tears down a view and calls the unsubscribe function for the view's listener. Register the view's listener second on that same mix. On a seek, teardown removes the second registration from the live array, but the dispatch snapshot still calls it against the torn-down view. Removing a listener before its turn should prevent it from running.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dispatch snapshot ignores removed registrations
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 2 -->
