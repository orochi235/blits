## A paused gridded mix keeps journals for frames that have expired
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Set a 10 ms grid, sync at 0 and 25, and pause at 25. Keep syncing while changing a voice's weight and probing. The voice journals use sampled time 20, while the transport stores the held frames at 25. The lookup for the first retained frame at 20 never finds the paused run, and the mix-time cutoff never moves. Control entries grow with the length of the pause even as their frames expire. The same mismatch affects input, host and band journals and the separate snapshot lookup in remember when using every: 0.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled timestamps used to find raw transport frames
- confidence: sure

## Expiring frames inside a pause can leave their journal entries growing indefinitely
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Sync to mix time 10, set rate to 0, and sync at host time 20. Repeatedly change a voice weight, sync again at 20, and probe. Frames.push bounds the equal-host-time suffix to 32 frames, but keeps the earlier frame at host time 10. Pruning uses that first frame as its only cutoff, so every removed frame's controls remain behind it in the log. With every: 0, remember uses the same prefix assumption for snapshots.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prefix-only journal pruning for frame cuts with gaps
- confidence: sure

## Grid sampling drops journals for frames still in the history window
- where: src/engine/history/history.ts:132 (past)
- scenario: Use a 100 ms grid with 100 ms history and write different voice weights after syncing at 110, 150, and 190. With the clock at 200, another weight write prunes the controls at sampled time 100 down to the last one (and any other writes in its frame). The transport still retains raw frames 110 and 150. A numbered seek to frame 110 should restore its own end-of-frame weight, but the surviving control entry for the cell is from frame 190 and cannot supply it. Host, input, band and snapshot pruning use the same cutoff.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pruning by sampled time without checking retained frame numbers
- confidence: sure

## A short pause leaves host-expired frames seekable after playback resumes
- where: src/engine/history/frames.ts:40 (Frames.push)
- scenario: With 250 ms of history, pause the clock, sync once per second for ten seconds, resume, then advance mix time by 16 ms. Fewer than 32 expired frames accumulate, so the pause never sheds any. The first advancing frame resets the paused run, and its old frames remain eligible for numbered reads and seeks until the mix-time window moves past the pause. HistoryOptions.ms promises that held frames age out by host time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: batched host-time expiry skipped when a held run ends
- confidence: sure

## The first scoped host refresh in a paused frame can become the mix-wide snapshot
- where: src/engine/history/history.ts:357 (recordHost)
- scenario: With lanes off and history inputs on, probe A and B through a stateless patch that returns host.x = 1. Pause and sync once to start a new numbered frame at the same mix time. Set host.x = 2, touch only A, and probe both. A reads 2 while B's untouched delta still gives 1. Because A was the first actual host read in the new frame, recordHost also logs its refreshed fields as the frame's mix-wide values. Projecting that frame after advancing then gives B 2.
- evidence: read
- severity: medium
- fix: src/engine/history/host-touches.ts
- size: function
- cause: scoped snapshot reused as the frame-wide baseline
- confidence: sure

## Continuous edits with sync stopped grow one frame's control journal without limit
- where: src/engine/history/history.ts:101 (noteControls)
- scenario: Enable history without a tape, probe a long-lived voice, then stop syncing while a slider drives its handle's weight and the host probes to redraw. Every slider event appends a full controls entry for the same late phase of the same frame. The cutoff cannot advance, and the pruning explicitly preserves the frame as a unit. Only its latest late controls are selected by seek and the preceding early controls by a strict read, yet the journal grows with every edit.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: no coalescing for repeated controls in one frame phase
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 6 findings, files read: 3 -->
