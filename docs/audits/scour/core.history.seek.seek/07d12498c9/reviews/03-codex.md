## A frame created by seeking back loses the owner's pending leap on a later seek
- where: src/engine/history/seek/seek.ts:382 (seekTo)
- scenario: Seek a backward-running fitted span forward across pending children, sync once, then seek back to the original owner-seek frame. Save the new frame number exposed by that seek, sync again, and seek to the saved number. The first back seek restores the pending children and the leap, then stamps a fresh frame without moving. The second back seek restores the same controls but loses the leap and treats crossed children as started from the owner's clock. Both frames should preserve the waiting children and settle them in order on the following move.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leaps.ts
- size: function
- cause: pending leaps are keyed to the source frame but not carried into the new frame
- confidence: sure

## A failed forward replay leaves the abandoned host frame as the replay watermark
- where: src/engine/history/seek/seek.ts:364 (seekTo)
- scenario: Supply a history tape whose redo throws once, seek back, then seek forward across a recorded cue. Replay ticks the cue's frame before calling redo. Error recovery restores the earlier frame number and host time while leaving ticked at the failed frame's host time. On retry, replay treats that cue as already behind the clock and moves its frame to ticked + HELD, even though the failed seek should have left the original replay position intact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete rollback of transport frame bookkeeping
- confidence: sure

## A paused transport keeps accumulating leap records after their frames expire
- where: src/engine/history/seek/leaps.ts:20 (leap)
- scenario: Keep a long-lived owner on a transport with finite in-memory history, set the transport rate to zero, and alternate forward handle seeks on the owner with syncs at advancing host timestamps. Each sync clears the active leap so the next handle seek adds another entry. The frame list expires old paused frames by host time but the leap filter compares only mix time, which stays constant. The owner's array and its retained descendant references grow for the length of the pause, and each new leap scans the growing array. Expired frames should no longer retain leap records.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: leap retention uses mix time alone
- confidence: sure

## Seeking to an earlier paused frame can restore a state snapshot from a later frame
- where: src/engine/history/seek/seek.ts:74 (restore)
- scenario: Pause the mix, save the current frame before probing a stateful subject, sync at a later host timestamp while mix time holds, and first probe the subject in the later frame. For example, initialize its step state from a host value and change that value before returning to the earlier frame. On seek, the later snapshot qualifies because its mix time equals the target. It supplies the already-initialized state and met sequence, although the subject should be met afresh because it had no state at the end of the target frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot selection ignores the target frame sequence
- confidence: sure

## Seeking the current numbered frame in jump mode replaces the recorded future
- where: src/engine/history/seek/seek.ts:343 (seekTo)
- scenario: Use a transport with `seek: 'jump'` and a history tape, record a cue or handle write, seek back before it, then seek to `{ frame: transport.seq }`. The current-frame path deliberately skips replay, but also substitutes undefined for the next stamp. It therefore treats the cursor as the end of the tape, jumps at the current time, and records a new jump on a branch that no longer plays the recorded call. Seeking to the current frame should leave the recorded calls ahead available to the next forward seek or sync.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: skipped stamp lookup is mistaken for end of tape
- confidence: sure

## Files read

src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 5 findings, files read: 2 -->
