## The playground reconstructs rate ramps with its own host clock arithmetic
- where: apps/playground/src/blits/player.ts:477 (Player.ramping)
- scenario: Play a ramp across the end of a looping score. The player scans its host operation log and subtracts frame intervals to decide how much ramp to restart. The transport already owns the remaining ramp, including timing changes from seeks and the debug panel, and CLAUDE.md requires demos to use blits for speed and clock behavior.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: duplicate ramp clock
- confidence: sure

## Replay drops the debugger seek that moved the playhead backward
- where: apps/playground/src/blits/player.ts:505 (Player.replay)
- scenario: Play to 800 ms, move the transport back to 400 ms in the debug panel, let the player capture the frame, then edit the composition. The operation log contains a landing at 400 after frames past 400. Rebuild cuts the log at the first frame past 400 and drops the recorded landing, including its recorded host time and the transport state it restored.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: replay assumes monotone score time
- confidence: sure

## Seek reports success when it rejects negative or NaN targets
- where: apps/playground/src/blits/player.ts:199 (Player.seek)
- scenario: Call seek(-1) or seek(NaN) from a positive playhead. The backward seek refuses the target, and the fallback rebuilds and can reset the playhead to the start, yet seek returns true. The documented failure return should be false with the score left in place.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fallback never reports failure
- confidence: sure

## Rebuild can throw after the debugger holds the initial frame
- where: apps/playground/src/blits/player.ts:418 (Player.popHeld)
- scenario: Hold the transport at score time 0 in the panel before its next animation frame. That frame records a landing at 0 and removes the only sync at host time 0. Editing the score rebuilds from that landing. Its rebase has no earlier sync to preserve, so its first sync starts the new transport at the later host timestamp, and the landing's unguarded seek to 0 throws because that predates the new transport.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held-frame compaction drops the initial sync
- confidence: sure

## Rebuild loses host rate changes after scrubbing back and forward
- where: apps/playground/src/blits/player.ts:466 (Player.seekBack)
- scenario: Play to 300 ms, set rate to 2, play past 400 ms, seek back to 200 ms, then seek forward to 400 ms. Blits replays the rate change from its tape and the player shows rate 2. Editing the score now rebuilds at 400 ms and restores rate 1 because the backward scrub deleted the rate operation and the forward scrub logged only its destination.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: player truncates calls that the transport can replay
- confidence: sure

## A debugger hold can be mistaken for ordinary playback on a rebased frame
- where: apps/playground/src/blits/player.ts:379 (Player.apply)
- scenario: With Loop on, use the panel to seek a held transport to the end of the score. After the player has followed that position, leave the tab hidden long enough to trigger a stall rebase. On the first frame back, the debugger queues the rebase and keeps the clock held. Since the player predicts no motion on a rebase, it clears following and the animation loop attempts a lap on the held transport.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/follow.ts
- size: function
- cause: clock equality is treated as proof the host controls the frame
- confidence: sure

## A failed pull can already have overwritten part of the visible frame
- where: apps/playground/src/blits/player.ts:52 (tryPull)
- scenario: A mix writes valid channels for the first subject and then produces an offset of the wrong width for a later subject. Pull writes into the caller's output as it goes. Its exception leaves a mixture of new and previous values, despite the player's guarantee that the last frame stands on error.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: publishes column writes before pull succeeds
- confidence: sure

## Playing with a picked subject can throw after a frame error was caught
- where: apps/playground/src/blits/player.ts:547 (Player.record)
- scenario: A runtime patch used by a mix throws when evaluated for the picked subject. The player's pull catches and reports the failure, then record probes the same failing mix without a guard. The exception escapes sync and the playback callback never schedules its next animation frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plot sampling bypasses frame error handling
- confidence: sure

## Changing a level while paused leaves the stage showing the old pose
- where: apps/playground/src/blits/player.ts:347 (Player.setLevel)
- scenario: Pause on a visible voice weighted by a level, then drag that level from 1 to 0. The level signal updates and the app redraws, but it redraws the same columns and plot snapshot until the player syncs or performs another pull.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slider changes do not refresh the displayed frame
- confidence: sure

## Outstanding bookings survive when a player is torn down
- where: apps/playground/src/blits/player.ts:163 (Player.list)
- scenario: Unmount a listed player while it has a future mark booked. Closing its mixes unregisters them from the debugger, but the booker remains installed and the outstanding booking never receives cancel. This is observable on the old player's event entries and also leaves its booker active if a caller still holds the mix.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/events.ts
- size: function
- cause: teardown skips booker cancellation
- confidence: sure

## The read-ahead field can trigger hundreds of thousands of synchronous projections
- where: apps/playground/src/blits/readBack.ts:31 (traceAhead)
- scenario: Enter 3600000 ms in the read-ahead field for a score with a procedural scalar voice. The library accepts the request under its generic point limit. At the default 5 ms grid it can retain roughly 720000 projected mix states in a single render, stalling the playground or exhausting browser memory. This inspector needs a bound on the work it initiates per refresh.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: unrestricted synchronous trace at a fixed grid resolution
- confidence: likely

## The rest indicator can throw after the readback inspector catches an evaluation error
- where: apps/playground/src/blits/readBack.ts:44 (restOf)
- scenario: Inspect a subject whose runtime patch throws when folded. Readback and tracing convert their evaluation errors into data, but atRest can fold the same subject on a cache miss. That exception escapes render before the inspector can show either diagnostic.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: rest evaluation bypasses inspector error handling
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/readBack.ts

<!-- done: 12 findings, files read: 3 -->
