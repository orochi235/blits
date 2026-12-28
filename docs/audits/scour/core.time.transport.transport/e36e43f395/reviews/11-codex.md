## A negative rate set inside Mix.call bypasses reverse playback
- where: src/engine/time/transport/transport.ts:1128 (setRamp)
- scenario: On a mix with history and a tape, sync at 0 and 100, then call `m.call('reverse', () => { m.rate = -1 })` and sync at 125. The grouped rate write passes validation but goes into the ordinary pace, so the next sync moves the current branch to 75 without seeking. A voice cued after time 75 stays on the current branch instead of restoring the frame at 75. The documented reverse rate should seek and restore history, including notifying onSeek.
- evidence: read
- severity: medium
- size: function
- cause: grouped rate changes bypass drive routing
- confidence: sure

## Clock queries skip the remaining hold of a replayed grouped rebase
- where: src/engine/time/transport/transport.ts:1005 (time), src/engine/time/transport/transport.ts:1039 (when)
- scenario: Sync to 100, call `m.call('resume', () => m.rebase())`, then sync to 200 and 250. Seek back to 0 and sync to 150 ms after the seek's host timestamp, as in the grouped-rebase test in test/engine/history/tape/onseek.test.ts. The mix is now at 100 with about 50 host ms of the recorded hold left. Asking `time` about a timestamp 25 ms later predicts about 125, although syncing there still reads 100. Asking `when(125)` likewise puts it about 50 ms early. A grid or lookahead client using those queries schedules against the wrong clock.
- evidence: read
- severity: medium
- size: function
- cause: clock queries omit replayRebaseGap
- confidence: sure

## Repeated pause writes grow the pace log after paused frames expire
- where: src/engine/time/transport/transport.ts:769 (syncAt)
- scenario: Use a transport with `history: { ms: 1000 }` and no tape or store. Sync it, set its rate to 0, and keep syncing every 16 host ms while a host control reapplies rate 0 after each sync. Every write at a different host time adds a Pace entry at the same mix time. Frames expire after the host-time window, but `pace.shed` only receives the mix-time cutoff, which the paused clock never reaches. The pace log grows for as long as the control runs even though no tape is configured and the equivalent clock entries can be coalesced.
- evidence: read
- severity: low
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: redundant held pace entries survive mix-time pruning
- confidence: sure

## A failed first sync can put a later frame before the first successful frame
- where: src/engine/time/transport/transport.ts:526 (cutShort)
- scenario: On a mix with history and a tape, let its reduce callback throw once on the first sync at timestamp 100. The throw happens before any mix moves, but after syncAt sets born and pushes the frame. The next sync at timestamp 90, such as from a restarted host clock, succeeds and leaves now at 90 alongside a history horizon of 100 and frames ordered 100 then 90. The history should begin at the first successful sync so its current frame is reachable.
- evidence: read
- severity: medium
- size: function
- cause: rollback leaves the first frame and birth time behind
- confidence: sure

## A rebased frame can reuse the previous frame's owner weight
- where: src/engine/time/transport/transport.ts:774 (syncAt)
- scenario: On a mix without a tape, probe a live span's child while the span has a weight function that returns an ordinary host variable. Change that variable, call rebase, and sync at a later host timestamp. With no pending pins, anchors or other mix changes, the sync begins a transport frame but neither moves the mix nor calls standStill, because its internal host time did not advance. The next probe reuses the previous owner weight cached against the unchanged mix frame. The new frame should read the changed weight while preserving the same playback position.
- evidence: read
- severity: medium
- size: function
- cause: stationary frame invalidation requires host clock advancement
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 5 findings, files read: 1 -->
