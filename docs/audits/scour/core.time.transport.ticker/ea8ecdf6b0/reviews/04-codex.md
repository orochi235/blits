## Removing a mix during wake dispatch can restart a stopped ticker
- where: src/engine/time/transport/ticker.ts:262 (ticker.add)
- scenario: Register a mix's own onWake listener before adding the mix to the ticker. Have that listener remove the mix and stop the ticker when a cue wakes it. Mixer.wake has already copied the listeners, so it still invokes the removed registration's bare wake callback. That callback restarts the ticker and can call after even with no mixes left. A wake from the removed registration should leave the stop in effect.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wake callback outlives its registration
- confidence: sure

## Closing can unsubscribe the same registration twice
- where: src/engine/time/transport/ticker.ts:320 (ticker.close)
- scenario: Give the ticker a Ticked adapter whose onWake cleanup calls its saved ticker remove as part of tearing down the adapter. close still has the registration in unwakes when it calls that cleanup. The remove deletes the registration and calls the same cleanup again. A cleanup that releases a reference or closes a handle releases it twice. The remove should do nothing once close starts.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: remove remains active during close
- confidence: sure

## The FPS cap can skip a frame after its clock goes backward
- where: src/engine/time/transport/ticker.ts:185 (frame)
- scenario: With fps 30 and injected RAF timestamps, sync a busy mix at 0 and then at 40 ms. The FPS grid advances to 33⅓ ms. If the injected clock resets to 35 ms on the next frame, frame detects the rollback against the last sync at 40 ms but skips the frame because 35 ms is ahead of the FPS grid and falls inside the cap interval. The backward frame should sync and restart the grid.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cap tests rollback against its grid instead of the last sync
- confidence: sure

## A ticker with injected frame timestamps exposes a different clock through now()
- where: src/engine/time/transport/ticker.ts:85 (ticker)
- scenario: Use the documented raf-only test clock with timestamps starting at 0. Follow site/src/snippets/guides/frame-loop/ticker.ts and initialize the mix with m.sync(loop.now()). The initialization uses performance.now(), while the first injected frame uses 0. The mix sees a clock rollback where both calls were intended to use the ticker's clock. An injected frame source needs a matching now for callers that read between frames, or an API that makes the absence of that clock explicit.
- evidence: read
- severity: low
- fix: src/types/ticker.ts
- size: design
- cause: public clock falls back to an unrelated time origin
- confidence: sure

## A failed frame request leaves an add or hold in effect without a release handle
- where: src/engine/time/transport/ticker.ts:270 (ticker.add)
- scenario: Supply a custom raf backed by a host frame service that throws while unavailable and can later accept requests again. If add throws from that first request, its registration and wake listener are already installed. Retrying add increments the stranded registration's count, so removing the successful retry still leaves the mix registered and syncing. A hold whose request throws at line 301 similarly leaves holds incremented and keeps subsequent frames running. A failed acquisition should leave no registration or hold behind.
- evidence: read
- severity: low
- fix:
- size: design
- cause: acquisition mutates state before frame request succeeds
- confidence: sure

## Files read
src/engine/time/transport/ticker.ts
<!-- done: 5 findings, files read: 1 -->
