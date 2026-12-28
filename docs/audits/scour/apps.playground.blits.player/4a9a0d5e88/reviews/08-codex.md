## Releasing a slider with no recorded moves leaves its override active in the mix
- where: apps/playground/src/blits/player.ts:253 (Player.release)
- scenario: Record the first take on a level with no moves, as App's onLevel does. Between releasing the override and compiling the take, levelOf falls back to the authored value while the mix keeps using the last slider value. Player.release alone leaves that mismatch until a rebuild or another level write.
- evidence: read
- severity: low
- fix:
- size: function
- cause: staging only writes levels with recorded moves
- confidence: sure

## A debugger hold displays levels and positions from ahead of the frozen frame
- where: apps/playground/src/blits/player.ts:398 (Player.apply)
- scenario: Use a composition with a moving place expression or a recorded level that changes over time, then hold it in the debug panel while playground playback keeps syncing. At mix time 500 with transport rate 1, the next frame prepares inputs for about 516 even though the debugger leaves the mix at 500. The player publishes those staged values at 500. This also makes live and replay reads disagree because a replayed land prepares its actual destination.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: predicted inputs stay staged when the sync lands elsewhere
- confidence: sure

## A rebuild cancels a transport ramp restored by a native rewind
- where: apps/playground/src/blits/player.ts:452 (Player.rememberSeekRate)
- scenario: Ramp playback speed from 1 to 2 over one second, play several frames into the ramp, then use native seek to rewind to an earlier frame inside that ramp. The native seek restores the earlier rate and the remainder of the ramp. Edit the composition there to trigger a rebuild. Replay reissues the remembered zero-duration rate write after the seek, pinning playback at the restored intermediate rate instead of continuing the ramp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rate restoration records a scalar and discards the remaining ramp
- confidence: sure

## Stationary replay history grows across pause and resume cycles
- where: apps/playground/src/blits/playerOps.ts:50 (coalesceHold)
- scenario: Set playback speed to zero, then repeatedly pause and resume the playground after gaps longer than 250 ms. usePlayback records a rebase when it schedules the frame and Player.sync records a second before syncing. Coalescing skips just one rebase, finds the other rebase where it expects the prior held frame, and leaves all three operations per cycle. With no advance in score time, history folding never removes them.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stationary compaction assumes at most one rebase between syncs
- confidence: sure

## Debugger sync steps leave the paused playground on its old frame
- where: apps/playground/src/blits/player.ts:579 (Player.fresh)
- scenario: Pause the playground at 500 ms with a moving voice, hold the mix in the debug panel, and step it forward while the transport rate is 1 and there are no intervening tape calls. The hold advances the transport with syncChecked. The player subscribes only to onSeek for external moves, so its playhead, columns and picked-subject plots stay at 500 until playback syncs or another action redraws the frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external redraw subscribes to seeks but misses sync-driven steps
- confidence: sure

## Folding the replay log discards state needed by retained frames
- where: apps/playground/src/blits/playerOps.ts:30 (foldHistory)
- scenario: Keep a composition running beyond its history window through the debug panel, with a looping stateful voice whose slew weight follows a recorded level. Once the replay prefix folds, rebuilding replaces every discarded frame with a single seek staged at the last discarded time. The state evolves using that one level value in place of its recorded changes. Retained frames then start with different state from what playback showed, including when scrubbing to the first retained frame.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: replay compaction keeps clock metadata without mix state or input history
- confidence: likely

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/playerOps.ts

<!-- done: 6 findings, files read: 3 -->
