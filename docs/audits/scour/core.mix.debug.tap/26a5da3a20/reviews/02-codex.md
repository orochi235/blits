## A shared transport can hand over a watcher-created frame before the outer sync moves
- where: src/engine/mix/debug/tap.ts:99 (flushEach)
- scenario: Put watched mix A before watched mix B on a shared transport. Probe A, then call transport.sync(16). While receiving A's pending frame, its watcher calls transport.sync(16) and probes B. The nested sync finishes before that probe, so B's new frame is still open when A's watcher returns. The outer sync's opening flush then reaches B and delivers and closes that new frame before the outer sync moves. The frame created by the watcher should be delivered in the pass after the outer move, as it would be if B had already been visited by the opening flush.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: opening flush checks each mix's live pending frame without a visit cutoff
- confidence: sure

## A watch callback's reads on another mix lose their watcher origin
- where: src/engine/mix/debug/tap.ts:316 (recordFrame)
- scenario: Watch A and B on one transport. Let A's watcher begin a frame by syncing and probing A, then, when that watcher-created A frame is delivered, have the callback sync and probe B twice. Both B visits were begun while a watcher-created frame was being delivered. Only the newest should wait under the documented echo rule. B's delivery object has no callback on the stack, so both visits are classified as host frames and both are delivered.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts
- size: design
- cause: frame origin follows the target mix's delivery instead of the active watch callback
- confidence: sure

## Releasing a running hold leaves a mix ticker waiting on the old grid deadline
- where: src/engine/mix/debug/hold.ts:263 (hold.free)
- scenario: A ticker is attached to a mix with a 100 ms grid. Run the hold at 0.5 and let the ticker settle for the next held grid boundary, then free the hold with no queued writes. The ticker listens to the mix's onWake. Rebase does not wake it, and free only calls the mix listeners when the hold rate was zero. The ticker continues waiting for the old half-speed deadline before it can sync and rebase to the host.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release wakes mix listeners only when the held clock was stopped
- confidence: sure

## Hold release applies the old hold rate to deadline queries from queued callbacks
- where: src/engine/mix/debug/hold.ts:155 (Held.deadline)
- scenario: With a gridded mix under a rate-zero hold, queue a host seek to an earlier frame, then free the hold. In the queued seek's onSeek listener, call mix.next at its current timestamp while a voice is playing. The release already routes syncs to the live transport, but next still applies the inactive hold's rate and returns Infinity instead of the live clock's finite next boundary.
- evidence: read
- severity: low
- fix: src/engine/time/grid-set.ts
- size: function
- cause: scheduling applies held timestamp conversion during release
- confidence: sure

## Stepping a forward-running drive seeks without playing the interval
- where: src/engine/mix/debug/hold.ts:110 (stepBy)
- scenario: Use a taped mix, sync forward, reverse briefly, then switch the mix rate to 2. Take a hold before the next sync hands forward playback back to the ordinary clock. A 20 ms step can play 20 ms by advancing the drive 10 ms. With any drive present, step bypasses sync and seeks directly, leaving Mix.played unchanged and skipping the drive's normal sync handoff and booking pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an active drive is treated as unable to advance toward the target
- confidence: sure

## Stepping across a recorded grouped rebase switches to seek before the replay gap is spent
- where: src/engine/mix/debug/hold.ts:120 (stepBy)
- scenario: Record a grouped rebase with a positive host gap and a call on the landing frame, then seek back before that frame, hold, and step beyond it. The first boundary sync reaches the start of the recorded gap. Replay leaves the call pending until the gap is spent, so the tape cursor stays put. The step treats that as no progress and seeks to the target, clearing the replay gap and skipping the remaining interval's normal playback accounting.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the replay-boundary sync omits the grouped rebase gap and equates tape cursor progress with clock progress
- confidence: likely

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts

<!-- done: 6 findings, files read: 2 -->
