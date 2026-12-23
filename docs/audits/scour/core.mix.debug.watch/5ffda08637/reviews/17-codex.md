## Probing a dropped mix can leave a watched frame pending forever
- where: src/engine/mix/debug/tap.ts:280 (recordFrame)
- scenario: Watch a mix on a shared transport, sync and drop it, then have the host probe its stopped pose for a static display. The next transport sync delivers that read, but a probe after the last transport sync leaves a frame pending. If the debugger keeps the entry and the host continues reading distinct subjects on the stopped mix, its sequence never changes and the frame and subject set keep growing. The retired tap should stop accumulating new reads after the drop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retirement clears existing reads but leaves recording enabled
- confidence: sure

## Dropping a mix before its first sync leaves its early primitive reads unbounded
- where: src/engine/mix/debug/early-reads.ts:16 (readEarly)
- scenario: Drop a shared mix before the first sync, then keep probing its initial pose for different string IDs. Dropping removes it from the transport's members and freezes its clock at NaN, so syncing the transport never clears this mix's reads and subsequent probes still add to the set. The normal first-sync bound does not apply to this detached mix.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/time/transport/joined.ts
- size: function
- cause: early-read tracking has no detached-state guard or cleanup
- confidence: sure

## A shorter retry of a failed hold step overshoots
- where: src/engine/mix/debug/hold.ts:205 (stepBy)
- scenario: Sync at 100 and hold an ordinary rate-1 mix. Have its reducer throw once before the mix moves during a 100 ms step. Transport sync restores its previous clock, but the hold keeps the attempted host time of 200. After the reducer recovers, step 20 ms. The Math.max against the stale line syncs at 200 and moves the mix to 200 instead of 120.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold clock is not reconciled with transport rollback
- confidence: sure

## A frame read during watcher reentry is delivered after its successor begins
- where: src/engine/mix/debug/tap.ts:47 (fit)
- scenario: Probe after sync(0). During delivery from sync(32), have the watcher once call sync(16) and probe the new frame. The nested frame is pending when the outer sync advances to 32, since flushEach already visited this mix. The callback for frame 16 runs only on another read or clock move, although frame 32 has already begun.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame delivery makes a single pass before a reentrant clock move
- confidence: sure

## A dropped mix's last watched frame can report the hold clock as host time
- where: src/engine/mix/debug/tap.ts:305 (recordFrame)
- scenario: Sync a shared transport at host time 100, take a paused hold, and sync at host time 200. Drop a watched member and drain its queued events before another sync. When that drain opens the frame record, the dropped branch takes the member's stopped timestamp of 100. The frame belongs to host sync 200, whose timestamp is still available on the transport control.
- evidence: read
- severity: low
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: stopped mix captures virtual time without the frame's host timestamp
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts
<!-- done: 5 findings, files read: 4 -->
