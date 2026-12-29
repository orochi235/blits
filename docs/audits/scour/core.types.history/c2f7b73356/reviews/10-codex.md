## The playback flag is documented as false during a replayable pause
- where: src/types/watch.ts:137 (Watched.canPlay)
- scenario: Record a pause followed by a rate write that resumes playback, then seek into the pause. The current rate is 0 but the clock can replay the rate write, so canPlay is true. A debugger following the unconditional rate-0 sentence would disable playback in this case. The stopped-then-resumed case in test/engine/mix/debug/hold.test.ts explicitly expects true.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the rate-zero sentence omits reachable taped calls
- confidence: sure

## Seeking to the current numbered frame leaves the watch frame open
- where: src/types/watch.ts:87 (Watched.watch)
- scenario: Watch a mix with history, sync it, probe a subject, then seek to { frame: mix.seq }. The numbered seek to the current frame bypasses debug.frame in seekWatched, so the watcher receives nothing and another probe remains in the same open frame. The documentation promises delivery and closure on the next seek, leaving a debugger that waits for that delivery waiting until a later frame.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the delivery contract omits a no-op numbered seek
- confidence: sure

## Paused frame numbers age out without being archived
- where: src/types/history.ts:12 (HistoryOptions.ms)
- scenario: Use a tape and a store with a 100 ms memory window, sync a mix, set rate to 0, and keep syncing at 16 ms intervals. Save the number of an early paused frame. Frames.push removes the old paused frames in a batch based on host time. pageTransport only receives the frames still present and selects by mix time, which has not advanced. Even a store that returns everything it received cannot prepare and project the saved frame after that batch, although the stored-history contract says frames leaving memory are paged.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/engine/history/paging.ts, src/engine/time/transport/transport.ts
- size: design
- cause: host-time frame eviction bypasses archive paging
- confidence: sure

## The play seek option can jump while a stopping ramp is still active
- where: src/types/transport.ts:14 (TransportOptions.seek)
- scenario: Sync a taped transport with a mix at rate 1 and start a ramp to 0 over 100 ms. Seek 100 ms ahead in mix time before the next sync. The ramp only covers 50 ms, so hostAhead cannot find a timestamp and seekTo jumps while preserving the ramp. The play option says the seek runs out the ramp on the way, which would leave rate 0 and no active ramp at the destination.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the option documentation omits the unreachable-target fallback
- confidence: sure

## Files read
src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 4 findings, files read: 4 -->
