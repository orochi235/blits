## The driver checker treats different Date, Map, and Set values as equal
- where: src/engine/history/history.ts:55 (equal)
- scenario: Have a checkDriver fixture sample a channel carrying a Date. If a seek returns new Date(0) where the baseline recorded new Date(1000), the checker's comparison sees two objects with no enumerable keys and reports a match. Date timestamps, Map entries, and Set members are all observable output.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts, src/engine/mix/debug/drivercheck.ts
- size: function
- cause: enumerable-key comparison ignores built-in value state
- confidence: sure

## Paused frames removed from the middle of memory never reach the history store
- where: src/engine/history/frames.ts:48 (Frames.push)
- scenario: Use a mix with a tape and a history store, hold it at rate 0, and save the frame numbers while syncing for longer than history.ms of host time. Once 32 old frames qualify, push splices them directly out. The store only receives frames that outgoing returns before shed advances the head, so preparing one of the spliced frame numbers cannot recover it. The equal-host-timestamp compaction at line 55 discards frames through the same path.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/time/transport/transport.ts
- size: design
- cause: paused-run eviction bypasses frame paging
- confidence: sure

## Same-timestamp syncs can grow paused history logs while the frame list stays bounded
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Start at host timestamp 0, set rate to 0, and advance the host timestamp to 1 with a history window of 100 ms. Repeatedly sync at 1 and write a different voice weight after each sync. Frames.push caps the run at host timestamp 1 but retains the frame at host timestamp 0. firstAt keeps returning that older frame at the shared mix time, so prunePaused never removes the control entries for the discarded frames after it. The same prefix assumption is used in remember to prune snapshots.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: log pruning assumes all missing frames precede the first retained frame
- confidence: sure

## A grid can disable paused history pruning when the transport stops between grid lines
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Use a 100 ms grid, sync at mix time 150, and set the transport rate to 0. Keep syncing at advancing host timestamps and change a voice's weight on each sync. Frames at transport time 150 expire, but noteControls passes the snapped time 100 into prunePaused. A frame at 100 is either absent or older than every expired frame at 150, so pruning never catches up. The mix-time cutoff stays fixed while paused and the controls log can grow indefinitely. The same time mismatch occurs in remember with every-frame snapshots.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: function
- cause: sampled time used to locate a run indexed by transport time
- confidence: sure

## Replaying a weight write can move it before the frame's recorded read
- where: src/engine/history/history.ts:104 (noteControls)
- scenario: With a tape, probe a voice in a frame, then change its weight. Advance, seek back before that frame, and sync through it without making a live probe there. The tape preserves the original after-read phase in replayedBeforeRead, but noteControls reads mix.looked, which can still be false in the replayed frame. It logs the weight write as early, so a numbered projection of that frame can use the new weight instead of the one the original probe saw.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: line
- cause: controls logging bypasses the tape's read-phase override
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 5 findings, files read: 3 -->
