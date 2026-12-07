## An invalid backward seek resets the player and reports success
- where: apps/playground/src/blits/player.ts:199 (seek)
- scenario: At 500 ms, call seek(-1). The transport rejects it, but the player treats the rejection as a reason to rebuild, discards the current run, lands at 0, and returns true. A rejected time should return false and leave the run at 500 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unreachable history and invalid targets share the replay fallback
- confidence: sure

## Changing a level while paused leaves the displayed frame stale
- where: apps/playground/src/blits/player.ts:347 (setLevel)
- scenario: Pause with a voice driven by a level, then move that level's slider. The handler updates the source and rerenders the UI, but the player never refreshes its stage columns or plot sample until another operation reads the frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: level writes do not refresh the frame
- confidence: sure

## Scrubbing backward under a debugger hold leaves the scrub queued
- where: apps/playground/src/blits/player.ts:199 (seek)
- scenario: Hold the transport in the debug panel at 500 ms, then scrub the playground to 200 ms using the default transport.seek mode. The debugger queues the transport seek until release. The player immediately reports success and cuts its replay log at 200 ms while the stage still shows 500 ms. The playground documents that this scrub replays immediately and drops the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a queued seek is treated as a completed backward seek
- confidence: sure

## Rebuilding after a rate change replays from history loses the rate
- where: apps/playground/src/blits/player.ts:466 (seekBack)
- scenario: Play to 300 ms, set rate 2, scrub back to 200 ms with transport.seek, then scrub ahead to 400 ms. The tape restores rate 2 on the forward seek. Edit the composition at 400 ms and its replacement runs at rate 1, since the backward scrub removed the rate change from the replay log and the forward seek only logged its destination.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the replay log discards operations the transport tape later re-applies
- confidence: sure

## A forward scrub makes the next lap extend an active rate ramp
- where: apps/playground/src/blits/player.ts:477 (ramping)
- scenario: Start a 1,000 ms rate ramp shortly before the score ends, then scrub forward while the ramp is active. The transport's forward seek advances its ramp clock. At the next lap, the player subtracts only time from sync operations and restarts the ramp with more time left than the transport had.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ramp time is reconstructed from an incomplete host log
- confidence: sure

## The player can loop a score while the debugger still holds it
- where: apps/playground/src/blits/follow.ts:16 (movedElsewhere)
- scenario: Set the transport rate to zero, hold it in the panel, and seek the debugger to the score end. The first player sync notices the seek, but subsequent frames expect and observe the same time because the transport itself has rate zero. Following becomes false and the playback loop calls lap even though the debugger still holds the score.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: timestamp disagreement is used as the only indication of debugger control
- confidence: sure

## A failed pull can leave a mix of old and new values on stage
- where: apps/playground/src/blits/player.ts:52 (tryPull)
- scenario: A pose error occurs in a later channel or subject after pull has written the earlier values into the displayed columns. The catch reports the error but keeps the partial writes, so the stage shows a hybrid of two frames instead of the last complete frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the non-atomic pull writes directly into the published frame
- confidence: sure

## A long read-ahead window can freeze the playground
- where: apps/playground/src/blits/readBack.ts:31 (traceAhead)
- scenario: Enter a 60,000 ms read-ahead window while inspecting a composition with a spring or another channel that needs a grid. At the default 5 ms spacing, one render can synchronously build about 12,000 projections, retained by the trace until all channels have been read. During playback the render repeats that work every frame, making playback and controls unresponsive.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: the interactive trace uses a fixed dense grid for arbitrary accepted durations
- confidence: likely

## Unlisting a finished player leaves its pending bookings active
- where: apps/playground/src/blits/player.ts:163 (list)
- scenario: Unmount the playground with a hit booked ahead of the playhead. Closing the mixes removes their debugger registrations, but leaves the player's booker hooked to the mix and the pending hit uncanceled. A retained old player or mix still has those bookings.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/events.ts
- size: function
- cause: teardown unlists the mixes without canceling the booker
- confidence: sure

## Score looping is implemented in the animation frame callback
- where: apps/playground/src/blits/player.ts:208 (lap)
- scenario: Play any looping score through its end. The animation frame callback calculates a wrapped time and calls lap, which manually seeks and reapplies the rate, instead of expressing the loop through blits. CLAUDE.md requires demos to express looping through the library and limits frame callbacks to sync, probe, and draw.
- evidence: read
- severity: low
- fix: apps/playground/src/app/usePlayback.ts
- size: design
- cause: score looping is orchestrated via frame-loop arithmetic
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/readBack.ts

<!-- done: 10 findings, files read: 3 -->
