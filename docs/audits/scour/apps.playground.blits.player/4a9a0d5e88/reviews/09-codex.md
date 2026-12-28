## Releasing a control with no recorded moves leaves the override audible
- where: apps/playground/src/blits/player.ts:253 (release)
- scenario: Move a level with no automation and release its override. The override disappears from `moved`, but staging only sets levels with recorded moves, so the patch keeps receiving the slider value instead of the authored value until a rebuild.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts
- size: function
- cause: release only reapplies automated levels
- confidence: sure

## An edit can leave the player with undersized color columns
- where: apps/playground/src/blits/player.ts:218 (rebuild)
- scenario: With an ordered blend mode and four voices, add a fifth voice without changing the stage. The rebuilt color stack grows from 18 axes to 22, but all three buffers retain their constructor capacity. The bulk pull reports a capacity error and leaves the old stage frame standing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: column allocation only happens at construction
- confidence: sure

## Folding discards the playback replay needs for early scrubs
- where: apps/playground/src/blits/playerOps.ts:30 (foldHistory)
- scenario: Play a score, run the transport past its end with the debug panel until the early history folds, then select “replay from 0” and scrub into the folded interval. Replay can only sync at zero and seek directly to the target, skipping the original frames and speed changes. A spring or slew can show a different pose there from the original playback.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: replay source frames replaced by a seek
- confidence: sure

## A held debugger frame displays automation from a future score time
- where: apps/playground/src/blits/player.ts:396 (apply)
- scenario: Author a moving level or stage placement, play at rate 1 and hold the clock in the debug panel. The next animation frame stages the time the clock would have reached without the hold. The transport stays at its old time, but the stage is drawn using those future inputs. Detecting the hold after sync should leave the displayed inputs at the time the transport reached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: staging uses predicted time even when sync lands elsewhere
- confidence: sure

## Rebuilding after a seek can turn a restored ramp into a constant speed
- where: apps/playground/src/blits/player.ts:452 (rememberSeekRate)
- scenario: Ramp from 1 to 2, let it finish, then scrub back into the ramp with transport.seek. The restored intermediate rate differs from 2, so the replay log adds an immediate rate write. An edit rebuilds the player, runs that write and cancels the remaining ramp. Playback should continue accelerating as it would have immediately after the scrub.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek rate snapshot omits the ramp remainder
- confidence: sure

## A normal frame after a debugger seek is replayed as a jump
- where: apps/playground/src/blits/follow.ts:16 (movedElsewhere)
- scenario: Seek backward in the debug panel between animation frames and resume. The next player sync advances from the new position by the expected amount, but the changed starting position makes the player replace the whole sync with a land operation. Rebuilding then anchors host time without advancing and seeks straight to the final time, losing the separate rewind and forward sync that a stateful patch originally ran through.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: external seek and subsequent sync collapsed into one operation
- confidence: sure

## Stage placement animation runs outside blits voices
- where: apps/playground/src/blits/player.ts:396 (apply)
- scenario: Use the playground README's sinusoidal placement expression. Every frame the player evaluates placement math at its predicted transport time and writes the positions from the host. CLAUDE.md requires demo motion to be driven by voices so the engine and debug panel can see it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts, apps/playground/src/blits/place.ts, apps/playground/README.md
- size: design
- cause: host-driven placement animation
- confidence: sure

## Repeated laps grow the replay log at the same score time
- where: apps/playground/src/blits/playerOps.ts:61 (prefixThrough)
- scenario: Loop a score whose length is a multiple of the frame interval, so playback repeatedly wraps exactly to zero. Each lap retains the previous lap's seek and rate operations at zero, then appends another pair. The time-window fold cannot evict entries at zero while the score stays inside that window. A later edit replays the accumulated operations and takes longer as the playground loops.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: lap bookkeeping preserves every prior operation at the wrap time
- confidence: sure

## A lap publishes plot history before restoring the preceding lap
- where: apps/playground/src/blits/player.ts:182 (lap)
- scenario: Subscribe to a picked subject's history and wrap with “replay from 0” enabled. The internal seek rebuilds, clears the old samples and synchronously notifies subscribers. Only afterward does lap restore the preceding history and notify them again. Subscribers see a partial history even though lap promises to carry their plots across the wrap.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nested seek publishes before lap commits
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/playerOps.ts

<!-- done: 9 findings, files read: 3 -->
