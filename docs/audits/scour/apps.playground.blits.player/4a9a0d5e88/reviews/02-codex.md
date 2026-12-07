## A backward panel seek makes subsequent rebuilds discard the latest playback branch

- where: apps/playground/src/blits/player.ts:505 (replay)
- scenario: Play to 1000 ms, seek to 500 ms in the panel, resume to 600 ms and edit the composition. The recorded operations include the original ascent past 600 followed by the panel landing at 500 and the new ascent. Rebuild truncates at the first operation past 600, losing the landing and the entire newer branch. The rebuilt composition should replay the host actions that led to the current frame.
- evidence: read
- severity: medium
- size: design
- cause: replay assumes recorded mix times are monotonic
- confidence: sure

## A backward scrub can report success after both seek paths refuse the target

- where: apps/playground/src/blits/player.ts:199 (seek)
- scenario: Call seek(NaN) while playing. The backward path falls back to replay when transport seek rejects the target. Replay rebuilds the player, never seeks to NaN, and seek returns true. The invalid target should return false and leave the running composition intact.
- evidence: read
- severity: low
- size: function
- cause: the backward fallback has no success check
- confidence: sure

## Forward scrubbing makes a ramp carry too much time into the next lap

- where: apps/playground/src/blits/player.ts:477 (ramping)
- scenario: Near the end of a score, ramp from 1 to 2 over 1000 host ms, then scrub forward far enough to consume most of the ramp. Let playback cross the loop boundary shortly afterward. The player ignores the ramp time consumed by the seek, so the next lap takes longer than the transport's remaining ramp duration to reach 2.
- evidence: read
- severity: medium
- size: function
- cause: the player reconstructs ramp progress from sync timestamps instead of reading transport.ramping
- confidence: sure

## Native backward scrubbing drops rate calls from the replay log even when the tape plays them again

- where: apps/playground/src/blits/player.ts:466 (seekBack)
- scenario: Set rate 2 at 500 ms, scrub to 300 ms in transport.seek mode, then continue playing past 500 ms. The transport restores rate 2 when it plays that call from its tape. Edit the composition after passing 500 ms. The rebuilt transport lacks the rate change that cutOps removed, so the playground resumes at the wrong speed.
- evidence: read
- severity: medium
- size: design
- cause: seek-back log truncation disagrees with the transport's retained tape
- confidence: sure

## Paused level sliders leave the stage and plots on the previous value

- where: apps/playground/src/blits/player.ts:347 (setLevel)
- scenario: Pause a score with a level controlling a visible voice and move its slider. The level signal and slider label change, but the stage uses the previous columns and the plot snapshot remains stale because setLevel never rereads the frame. The pose should follow the slider at the paused playhead.
- evidence: read
- severity: medium
- size: function
- cause: level updates skip the paused-frame refresh
- confidence: sure

## Immediate live edits leave a paused stage stale

- where: apps/playground/src/blits/player.ts:297 (live), apps/playground/src/blits/player.ts:317 (liveMix)
- scenario: Pause with a visible voice and use the live mix's immediate mute. The mix changes and the UI marks live changes in force, but the displayed columns and selected subject sample still show the unmuted pose until another sync or scrub. An immediate live operation should update the displayed frame at the same playhead.
- evidence: read
- severity: medium
- size: function
- cause: live actions update the mixes without reading or publishing the frame
- confidence: sure

## A failed pull can overwrite part of the last good frame

- where: apps/playground/src/blits/player.ts:52 (tryPull)
- scenario: A pull writes a subject's offset and then throws reading a later channel whose value has the wrong width. The catcher returns an error with the offset already changed and the remaining columns still on the old frame. The stage should keep the entire last good frame, as tryPull promises.
- evidence: read
- severity: medium
- size: function
- cause: the output columns are used as scratch space for a fallible pull
- confidence: sure

## An unrelated solo failure suppresses the full mix's error

- where: apps/playground/src/blits/player.ts:450 (pull)
- scenario: A solo throws one error and the full mix throws a different one, for example from a weight function that fails only when the other voices are audible. The errors list shows the solo failure and hides the reason the full stage failed. Distinct failures should each be reported.
- evidence: read
- severity: low
- size: function
- cause: full-mix error suppression checks only whether any solo failed
- confidence: sure

## Picking a subject can bypass frame error recovery and stop playback

- where: apps/playground/src/blits/player.ts:547 (record)
- scenario: Pick a subject and play a frame where a live weight signal throws while a solo evaluates that subject. The guarded pull records the failure, but record probes the same mix without a guard. The exception escapes sync before the animation callback schedules the next frame.
- evidence: read
- severity: medium
- size: function
- cause: history sampling evaluates the same fallible mix outside the frame error handler
- confidence: sure

## A sync after a stall can make a still-held panel clock trigger a loop

- where: apps/playground/src/blits/follow.ts:16 (movedElsewhere)
- scenario: Hold the panel at the end of a looping score and let a frame establish that the player is following. Return after an animation gap over 250 ms. The player predicts a stationary clock because it requested a rebase, and both deltas tested here are zero. It clears following and the playback callback calls lap on the still-held transport, queueing score seeks and rate changes for panel release.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, src/types/transport.ts, src/engine/time/transport/transport.ts
- size: design
- cause: delta comparison cannot distinguish a debug hold from an expected stationary frame
- confidence: sure

## A long trace requested from the playground can stall the interface

- where: apps/playground/src/blits/readBack.ts:31 (traceAhead)
- scenario: Put a nonlinear or bounded channel on a picked subject and enter 4000000 ms in the trace-ahead field. This is accepted by the field and below the engine's point limit. At the default 5 ms grid the trace can synchronously evaluate about 800000 projected poses and build matching runs on a single render, then repeat on subsequent frames. An interactive trace should cap its point budget or choose a coarser grid as the horizon grows.
- evidence: read
- severity: medium
- size: function
- cause: the interactive trace uses a fixed default grid for arbitrary horizons
- confidence: sure

## A panel hold drops the last advancing frame from the replay log

- where: apps/playground/src/blits/player.ts:414 (popHeld)
- scenario: Advance normally from 480 to 500 ms and engage a zero-speed panel hold. The first held frame at 500 removes the real 500 ms sync and replaces it with a land operation. A rebuild rebases at 480 and seeks to 500 instead of replaying the advancing frame. A stateful patch that needs the original frame step or a mark that was booked during that sync can replay differently.
- evidence: read
- severity: medium
- size: function
- cause: held-frame deduplication treats an advancing sync and a stationary frame as interchangeable
- confidence: sure

## Player teardown leaves its booker and pending bookings attached

- where: apps/playground/src/blits/player.ts:163 (list)
- scenario: Unmount a player with an upcoming mark already booked. list(false) unregisters the mixes from the debug panel, but it does not cancel the booker or the pending bookings. If a caller still holds the old player or transport, the booker remains installed and the outgoing player's event log can still be updated.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/events.ts
- size: function
- cause: teardown only unregisters debug entries
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/readBack.ts

<!-- done: 13 findings, files read: 3 -->
