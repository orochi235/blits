## A rate change inside Mix.call bypasses reverse playback
- where: src/engine/time/transport/transport.ts:1128 (setRamp)
- scenario: On a taped mix, sync at 0, 100 and 200, then call `m.call('rewind', () => { m.rate = -1 })` and sync at 250. The grouped write installs a negative ordinary pace, so the normal sync appends a frame at 150 and tries to move the existing mixes backward in place. A standalone rate write instead starts a drive that restores the recorded state at 150. Once a drive exists, the same grouped shortcut also leaves it running if a caller sets rate 1 inside a group.
- evidence: read
- severity: high
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: grouped writes bypass drive routing
- confidence: sure

## A failed sync leaves an unplayed frame in the history index
- where: src/engine/time/transport/transport.ts:529 (cutShort)
- scenario: With a taped mix and a `reduce` callback, sync at 100, have `reduce` throw once on `sync(200)`, then let it succeed on `sync(150)`. The first attempt calls `tick(200)` before asking `reduce`, so the throw leaves `now` at 100 but keeps a numbered frame at 200. The retry appends 150 after 200. A seek by the failed frame number can now move to a frame that never played, and time-based frame searches receive an out-of-order index.
- evidence: read
- severity: medium
- size: function
- cause: abort restores host time but retains the frame
- confidence: sure

## Clock queries run ahead while a replayed rebase still holds the clock
- where: src/engine/time/transport/transport.ts:1009 (time)
- scenario: Reuse the grouped rebase sequence in `test/engine/history/tape/onseek.test.ts`: sync to 100, request `rebase` in a `Mix.call`, sync at 200 and 250, then seek to 0. After syncing at `base + 150`, replay has put the mix at 100 with roughly 50 ms of the hold left. `time(base + 175)` predicts about 125, but syncing at that timestamp leaves the mix at 100. `when` likewise inverts the pace without the outstanding hold, and `next` can use the early clock prediction to schedule a grid boundary before it can be sampled.
- evidence: read
- severity: medium
- size: function
- cause: clock queries omit the remaining replay rebase gap
- confidence: sure

## A reverse sync fires onWake on a mix it restores
- where: src/engine/time/transport/transport.ts:351 (undrop)
- scenario: On a shared taped transport with two mixes, subscribe to the second mix's `onWake`, sync through 200, drop that mix, and sync to 300. Set the transport rate to -1 and sync at 450 to land at 150. The reverse seek restores the dropped mix and stirs it, and `unhush` calls its listener before `sync` returns. The restored mix was absent when `syncChecked` set the members' `syncing` flags, and `undrop` never sets its flag. `Mix.onWake` promises silence during sync.
- evidence: read
- severity: medium
- size: function
- cause: sync flags cover only the initial membership
- confidence: sure

## Files read
src/engine/time/transport/transport.ts

<!-- done: 4 findings, files read: 1 -->
