## A history store cannot recover numbered frames evicted during a pause
- where: src/engine/history/frames.ts:49 (Frames.push)
- scenario: Give a mix a history store and a 100 ms window, pause it at rate 0, and keep syncing at increasing host timestamps. Once 32 frames are older than the host-time window, push splices them out directly. The store only sees frames returned by outgoing, which now skips those frames permanently, so prepare({ frame }) cannot recover an evicted frame even after the mix resumes. The store contract says the window limits memory and the store preserves reach.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/paging.ts
- size: design
- cause: paused-frame eviction bypasses paging
- confidence: sure

## Paused history logs grow when the clock stops between grid lines
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Use a 10 ms grid, pause at clock time 105 with sampled time 100, and keep syncing and probing while changing a recorded host field or voice weight. Transport frames are stamped 105, but pruning asks for the first frame at 100. That lookup either finds an older frame from before the pause or returns undefined. The control, host, input and band logs can grow for the whole pause even as the corresponding numbered frames expire. The snapshot cleanup in remember makes the same lookup, so history.every: 0 can grow the snapshot list too.
- evidence: read
- severity: medium
- size: function
- cause: frame lookup uses sampled time for raw clock frames
- confidence: sure

## Live replay records late control writes as if they preceded the frame's read
- where: src/engine/history/history.ts:104 (noteControls)
- scenario: Read a voice at weight 1, then change its weight to 0.5 after the probe in the same frame. Seek to before that frame and let sync replay the write. Replay begins a fresh frame with looked false and supplies the recorded late phase through replayedBeforeRead. noteControls ignores that phase and writes sync: true. A strict project of the replayed frame now uses 0.5 even though the corresponding original read and projection used 1.
- evidence: read
- severity: medium
- size: line
- cause: control logging ignores replay's recorded read phase
- confidence: sure

## Same-host-time frame eviction leaves a growing hole in paused history logs
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Pause a mix with a positive history window, sync once at an earlier host timestamp, then repeatedly write a voice's weight and sync at the same later host timestamp. Frames.push bounds the repeated-timestamp suffix at 32 while preserving the earlier same-mix-time frame. The control log trims only entries preceding that earliest frame and keeps entries for every removed frame in the suffix. The same cutoff is used for input, host and band logs and in remember for snapshots.
- evidence: read
- severity: low
- size: design
- cause: pruning assumes paused eviction removes a contiguous prefix
- confidence: sure

## Repeated control writes without a sync retain every intermediate value
- where: src/engine/history/history.ts:104 (noteControls)
- scenario: Stop syncing a mix with history and keep changing a voice's weight from an input handler. All changes append to the same frame in the control log, and calling probe between writes still does not begin a transport frame. Strict reads can only select the final early value and seeks can only select the final value, yet the log keeps growing for as long as syncing is suspended, even without a tape.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts
- size: function
- cause: redundant control entries within a frame are never collapsed
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 5 findings, files read: 3 -->
