## A numbered frame missing from a completed load is reported as needing preparation again
- where: src/engine/history/unpage.ts:132 (preparedFrame)
- scenario: Keep the sequence of a frame during a long rate-zero run. Let the held-frame sweep in Frames.push remove it, then resume until the oldest resident sequence is past it. Await prepare({ frame }) against the in-memory store used by the paging tests. The store never received the swept frame, and project({ frame }) and seek({ frame }) keep throwing HistoryMiss with instructions to prepare that same frame. A completed load that covers the requested sequence should either recover the frame or report that it is unavailable.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/frames.ts, src/engine/time/transport/transport.ts
- size: design
- cause: held-frame eviction bypasses paging and lookup treats a completed miss as an unprepared read
- confidence: sure

## The leaving monitor can retain a paged-out voice for the rest of a pause
- where: src/engine/history/leave-expiry.ts:25 (watchLeavings)
- scenario: Cue a revivable voice with a store, probe and drop a subject shortly before pausing, then fade the whole voice out during a later held frame. Keep syncing at rate zero long enough for that finish frame to expire. The entire voice, including its earlier leaving, is paged and released from mix.gone. The pre-pause frame containing the subject leaving stays in memory because mix time is stationary. The monitor keeps returning true for that leaving and its map strongly holds the original voice and its subject state for as long as the pause continues. Releasing the voice after its whole page succeeds should also remove its monitor entry.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/release.ts
- size: function
- cause: the strong leaving-monitor entry survives voice release
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
