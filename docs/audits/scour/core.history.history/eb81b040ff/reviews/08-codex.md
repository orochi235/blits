## Input, control, host and band logs retain entries for discarded paused frames
- where: src/engine/history/history.ts:118 (prunePaused)
- scenario: With a 100 ms history window, pause a mix after reaching a frame at host time 100, then repeatedly sync at host time 110, change a handle's weight, and probe. The frame list caps the repeated-timestamp suffix while retaining the frame at 100. The control log grows on each iteration. Changed input readings, host field snapshots and band state have the same retention problem. Pruning should remove entries in discarded frame ranges while preserving values needed to seed the retained frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning checks the oldest sequence and misses holes in the retained run
- confidence: sure

## Every-frame snapshots retain copies for discarded paused frames
- where: src/engine/history/history.ts:533 (remember)
- scenario: Use `history: { ms: 100, every: 0 }` with a stateful patch. Pause after a frame at host time 100, then repeatedly sync at 110, seek the voice to a new position and probe the subject. The retained frame at 100 keeps the snapshot cutoff fixed even as the frame list discards intervening frames. Each new snapshot keeps another copy of the subject state. The snapshot log should retain the copies and seeds needed by readable frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot pruning assumes a contiguous paused frame run
- confidence: sure

## An off-grid pause disables pruning of per-mix history
- where: src/engine/history/history.ts:124 (prunePaused), src/engine/history/history.ts:533 (remember)
- scenario: Set a 100 ms sampling grid and pause at mix time 150 ms. Sync with increasing host timestamps while changing a voice's weight and probing a stateful patch with `history.every: 0`. The controls and snapshots are filed at sample time 100 ms. Their pruning searches for transport frames at 100 ms, although the paused frames being aged out are at 150 ms. If there is no frame at 100 ms the pruning is skipped. The logs keep growing while the clock is paused. They should use the retained transport frame sequences to prune records at the sampled time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled grid time used as a transport frame timestamp
- confidence: sure

## Repeated probes can accumulate unlimited snapshots in one numbered frame
- where: src/engine/history/history.ts:570 (remember)
- scenario: With `history.every: 0` and a stateful patch, pause by stopping syncs and continue applying outside changes with `touch(subject)` and probing. Each touch invalidates the patch's cached sample, so each probe adds a snapshot at the same time and sequence. Reads select the last snapshot at that sequence, but neither pruning path removes its predecessors while this frame stands. Keep the readable snapshot for the frame instead of accumulating copies on every touch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshots append without coalescing one frame's repeated reads
- confidence: sure

## Handle writes accumulate control records while sync is stopped
- where: src/engine/history/history.ts:104 (noteControls)
- scenario: Use history without a tape, sync once, probe, and stop syncing while a slider keeps writing the handle's weight. Each write appends a late control entry at the same time and sequence. Strict reads exclude all those late entries and inclusive reads use only the latest one. The history window cannot advance while sync is stopped, so the control log grows with every slider event. Retain the last early and last late controls for the standing frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: append-only control logging within a single numbered frame
- confidence: sure

## History snapshots throw on callable pose values accepted by replacement channels
- where: src/engine/history/history.ts:494 (snapOf), src/engine/history/history.ts:231 (copyHeld), src/engine/history/history.ts:304 (copyHeldInto)
- scenario: Use an in-memory history and a `last<() => string>()` channel. A sampler keeps a plain counter with `setting.keep` and returns a function in that channel. The live fold supports the replacement value, but the history snapshot calls strict `clone` on its delta and the probe throws. The same failure occurs when a `from: 'current'` voice takes a callable channel as its base. The sample-copy contract preserves callable values by reference, and the regular base capture already uses that policy.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: strict state cloning used for pose samples
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 6 findings, files read: 3 -->
