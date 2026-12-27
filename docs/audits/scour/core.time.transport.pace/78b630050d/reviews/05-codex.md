## A fresh ticker calls after on a hold-only frame
- where: src/engine/time/transport/ticker.ts:111 (ticker)
- scenario: Register `after` on a fresh ticker and take a `hold`, with no mixes or wake calls. The first frame calls `after` because the initial `woken` flag is true. A hold alone should only keep frames and syncs coming.
- evidence: read
- severity: low
- size: line
- cause: initial hold is treated as a wake
- confidence: sure

## Closing during onWake leaves a registration on the closed ticker
- where: src/engine/time/transport/ticker.ts:230 (ticker.add)
- scenario: A custom `Ticked.onWake` installs a subscription, synchronously calls the ticker's `close()` during setup, and returns its cleanup. Close runs before the registration enters the map, so add stores it afterward and its cleanup never runs on close. Closing should release the subscription and leave the ticker empty.
- evidence: read
- severity: low
- size: function
- cause: subscription setup can close the ticker before registration
- confidence: sure

## A pause moves the reported host time of the history boundary
- where: src/engine/time/transport/pace.ts:287 (Pace.firstKept)
- scenario: On a transport with 100 ms of history, sync from host 0 to 100 at rate 1, pause at mix time 100, resume at host 500, and sync to host 600. The horizon is mix time 100, but shedding removes both clocks that reached and held 100 because their successors start at exactly the horizon. `when(100)` now reports host 500, the resume, instead of host 100, the first arrival. A voice mark at that boundary uses the same inverse.
- evidence: read
- severity: medium
- size: function
- cause: pruning drops the first arrival at an inclusive boundary
- confidence: sure

## An unlimited late booking window misses a newly passed announcement
- where: src/engine/time/transport/announce.ts:77 (landAnnounced)
- scenario: Use a booker with `late: Infinity` as in the playground, on a mix without history. Sync at 80, announce a mark for host time 100, and sync at 110 with that booker and a 5 ms lookahead. The announcement is gone before the booker's first scan that can see it. It should be delivered once, 10 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: the pruning window excludes unlimited late bookers before they scan
- confidence: sure

## Announcing a bookable mark leaves a sleeping ticker asleep
- where: src/engine/time/transport/announce.ts:49 (announce)
- scenario: Add a mix with a mark booker to a ticker, and let it become inert with no voices or pending marks. Call `mix.announce('beat', { at: mix.timestamp + 100 })`. That mark now makes the booker pending, but announcing only updates the mark list, settles the transport, and records a tape operation. The ticker gets no wake and the booker never scans until another call wakes it.
- evidence: read
- severity: medium
- size: function
- cause: adding a mark does not notify sleeping consumers
- confidence: sure

## An exception while checking inert stops all ticker frames
- where: src/engine/time/transport/ticker.ts:198 (ticker.frame)
- scenario: A mix's `inert` check throws once while evaluating a motion parameter, with another mix on the same ticker still moving. The exception exits the frame after the pending request was cleared, before the other mix's due check and before scheduling another frame. The ticker should forward the error and continue ticking.
- evidence: read
- severity: medium
- size: function
- cause: the inert read is outside the per-mix error boundary
- confidence: sure

## A gridded ticker can draw before the grid crossing
- where: src/engine/time/transport/ticker.ts:153 (ticker.frame)
- scenario: Run a changing mix with a 100 ms grid by injected animation frames. After syncing at 0, deliver a frame at 99.5 and then one at 116. The 1 ms slack admits the first frame and calls `after` with the old grid sample, then calls it again at 116 when the boundary really has passed. The first frame should be skipped.
- evidence: read
- severity: low
- size: function
- cause: frame pacing slack also applies to semantic grid boundaries
- confidence: sure

## A backward clock reset can strand a gridded ticker at the old boundary
- where: src/engine/time/transport/ticker.ts:153 (ticker.frame)
- scenario: Drive a gridded mix with injected animation-frame timestamps and no separate clock, as in the ticker grid tests. After a sync at 10000 that predicts the next boundary at 10100, restart the timestamp source at 0. Frames at 0, 16, and onward are discarded before the ticker's backward-clock handling or the transport's rebase can run. The ticker should sync the reset frame and compute a new boundary.
- evidence: read
- severity: low
- size: function
- cause: old boundary filtering precedes clock reset detection
- confidence: sure

## Files read

src/engine/time/transport/announce.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts
<!-- done: 8 findings, files read: 4 -->
