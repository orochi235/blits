## Changing a level while playback is paused leaves the stage and plots stale
- where: apps/playground/src/blits/player.ts:347 (setLevel)
- scenario: Pause with a level-driven voice visible and a subject picked, then drag its level slider. The setter updates the level but only the app rerenders. The stage still reads the old columns and plots still read the old snapshot. Refresh the displayed pose and sample immediately, as a pointer move does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: level setter does not refresh the displayed frame
- confidence: sure

## A failed pull can replace only part of the last good frame
- where: apps/playground/src/blits/player.ts:46 (tryPull)
- scenario: A custom function patch returns valid poses for the first subjects, then returns an object with a throwing channel getter for a later subject. The library writes each earlier subject directly into the destination during pull, so the error path leaves a mix of current and old poses. The previous complete frame should remain visible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pull writes directly into published columns
- confidence: sure

## An invalid backward seek rebuilds the player and reports success
- where: apps/playground/src/blits/player.ts:194 (seek)
- scenario: At 500 ms, call seek(-1) or seek(NaN). The native seek rejects the time, but the fallback replaces the build and cannot reach that target. The call returns true, resets the displayed clock to 0, and drops live changes. The documented failure should return false and preserve the current frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: replay fallback accepts invalid targets
- confidence: sure

## Rebuild after a native backward seek can jump the playhead forward
- where: apps/playground/src/blits/player.ts:466 (seekBack)
- scenario: Sync at host times 100, 200, and 300 ms at rate 1, seek back to mix time 150, then sync at host time 316. Playback lands at 166. The seek cut the log after host 100 and did not record the host 300 anchor. On a rebuild, replay seeks to 150 after host 100, then runs the full 216 ms to host 316 and lands at 366 instead of 166.
- evidence: read
- severity: high
- fix:
- size: design
- cause: backward seek truncates the host clock anchor
- confidence: sure

## Rebuild loses a rate change that the native tape replayed
- where: apps/playground/src/blits/player.ts:493 (cutOps)
- scenario: Play to 300, set rate 2, play to 600, seek back to 200 with native seek, then seek forward to 400. The transport tape restores rate 2 on the forward seek. The player's log permanently dropped the rate write on the backward seek, so a subsequent rebuild stays at rate 1.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: player truncates future rate writes still retained by the transport tape
- confidence: sure

## Seeking forward during a speed ramp makes the next lap ramp too slowly
- where: apps/playground/src/blits/player.ts:477 (ramping)
- scenario: Ramp from 1 to 3 over 1000 ms, then scrub ahead by 500 ms of mix time before the ramp finishes. The default transport seek plays at the current rate and uses up part of the ramp. If playback then loops while the ramp is active, the player subtracts only sync gaps and starts the next lap with too much ramp time left.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: player reconstructs ramp progress from syncs and omits time consumed by seeks
- confidence: sure

## A frame after a host stall can mistake a debug hold for ordinary playback
- where: apps/playground/src/blits/player.ts:377 (apply)
- scenario: The debug panel holds the transport at the score end while looping is enabled, then the tab has a frame gap over 250 ms. The player queues a rebase, the debugger keeps the clock still, and both tests for external movement now see equality. The caller starts a lap while the debugger still owns the clock, shifting plot history and queuing a seek and rate write that take effect when the hold is released.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/follow.ts
- size: design
- cause: clock comparisons cannot distinguish a debug hold from a player rebase
- confidence: sure

## Immediate live controls leave a paused stage showing its old pose
- where: apps/playground/src/blits/player.ts:297 (live)
- scenario: Pause playback and use the live panel to seek a visible voice to another phase. The callback changes the voice and the caller rerenders, but the stage columns and picked-subject plots are only refreshed by a later frame read. The same stale frame occurs after an immediate full-mix mute through liveMix. The paused frame should show the immediate edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live actions skip reading and publishing the changed pose
- confidence: sure

## Picking a subject bypasses the frame reader's error handling
- where: apps/playground/src/blits/player.ts:547 (record)
- scenario: A custom function patch returns an object with a channel getter that throws for the picked subject. The user's function returns successfully, but evaluating the getter during pose normalization throws outside the expression wrapper. The player's pull catches the error, then the picked-subject probe retries it without a catch, escaping the frame callback and stopping playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pose sampling has an unguarded probe path
- confidence: sure

## The read-back panel can throw before displaying a captured read error
- where: apps/playground/src/blits/readBack.ts:44 (restOf)
- scenario: A picked subject's custom function patch produces a throwing channel getter after an edit invalidates its prior pose. Read-back and trace can capture read failures, but the same panel calls restOf, which may fold the pose in atRest and let the exception escape rendering. Report an unavailable rest reading while allowing the other results to render.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: rest query evaluates the pose without an error boundary
- confidence: likely

## A held score accumulates replay operations if its frame callback is throttled
- where: apps/playground/src/blits/player.ts:415 (popHeld)
- scenario: Set speed to zero while playback's animation frame loop remains running, and let the browser deliver frames more than 250 ms apart. Each frame appends a rebase before its stationary sync. The rebase prevents popHeld from seeing the preceding sync, so the replay log grows by two operations per frame while the score stays at the same time. Both memory and the next rebuild's work grow with the time spent held.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rebases interrupt held-frame compaction
- confidence: sure

## A large trace-ahead value can block the playground on every frame
- where: apps/playground/src/blits/readBack.ts:29 (traceAhead)
- scenario: With a custom animated channel that needs grid sampling, enter 1000000 ms in Trace ahead. The library's default 5 ms grid permits around 200000 projected poses, retained in maps until the trace completes. The read-back panel requests the trace synchronously again on each playback render, making the UI difficult to use or to recover through the same control.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: user-controlled trace horizon has no interactive sampling budget
- confidence: likely

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/readBack.ts

<!-- done: 12 findings, files read: 3 -->
