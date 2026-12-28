## Repeated laps retain an ever-growing replay log
- where: apps/playground/src/blits/player.ts:525 (seekBack)
- scenario: Loop the same score at a steady frame interval with each lap landing at the same remainder. The previous lap's seek and rate entries already sit at that remainder, so cutOps keeps them and the new lap appends another pair. The fold cutoff stays below zero throughout ordinary playback because history is longer than the score. Leaving the loop running grows memory and the work of the next rebuild for as long as it runs.
- evidence: read
- severity: medium
- size: design
- cause: lap boundaries accumulate below the score-time cutoff
- confidence: sure

## A native seek loses the restored ramp when replayed
- where: apps/playground/src/blits/player.ts:452 (rememberSeekRate)
- scenario: Start a positive speed ramp, play through its end, then scrub back to the middle of it and edit the score. Native seek restores the instantaneous speed and the remaining ramp, but the log adds a zero-duration rate write when the speed changed. Rebuild replays that write, canceling the ramp, so the edited score advances at the scrub point's speed instead of continuing the ramp.
- evidence: read
- severity: medium
- size: function
- cause: seek restoration records only instantaneous rate
- confidence: sure

## Releasing a level override can leave its value applied
- where: apps/playground/src/blits/player.ts:253 (release)
- scenario: Set a level with an authored value and no recorded moves, then release that slider override. The override disappears from moved, but prepare only sets levels with recorded moves. The mix continues using the override's last value until a rebuild, even though the level is now shown as authored.
- evidence: read
- severity: medium
- size: function
- cause: release depends on staging a recorded move
- confidence: sure

## Debugger-held frames stage inputs for a time they never reach
- where: apps/playground/src/blits/player.ts:398 (apply)
- scenario: Hold the playground transport in the debug panel while playback is running and a recorded level is changing. transport.time predicts the ordinary next frame, so prepare applies that frame's level and placement. The hold keeps transport.now fixed, but the player draws and samples with the speculative inputs still in place. The settled picture and displayed level can show values from ahead of the debug playhead.
- evidence: read
- severity: medium
- size: design
- cause: inputs are staged against an unheld clock prediction
- confidence: sure

## A paused debugger seek leaves the replay log at the old clock position
- where: apps/playground/src/blits/player.ts:587 (fresh)
- scenario: Pause playback, use the panel to seek back across a speed change, and edit the composition before resuming. The seek callback updates the display but leaves the operation log and lastNow untouched. The edit rebuilds from the prefix picked by score time, skipping the debugger's seek and its restored rate or ramp. The rebuilt transport can therefore resume with a different clock from the one displayed before the edit.
- evidence: read
- severity: medium
- size: function
- cause: debugger seek is published without recording its clock transition
- confidence: likely

## Live timing offsets start a waiting group's ramp too early
- where: apps/playground/src/blits/player.ts:309 (liveRate)
- scenario: Before a delayed group starts, use the Live panel to ramp its rate from 1 to 2 over 100 ms. The engine starts the ramp at the group's cue. The player gives Timing the current parent clock as the ramp start, so offsets for voices owned by the group can be calculated at full speed while the actual group is still ramping. The Timing tool derives a second clock instead of asking the engine.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingClock.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: Timing anchors the ramp at the control write instead of the engine's start
- confidence: sure

## Folding a replay prefix can change the state at the first retained frame
- where: apps/playground/src/blits/playerOps.ts:40 (foldHistory)
- scenario: Let the debug panel run beyond the score and its history window with a recorded level that drives a spring. Once more than 120 old entries are folded, an edit or replay replaces all those staged frames with a single seek that stages only the destination value. A spring entering the retained window can have a different pose or velocity because it never received the earlier targets. Retaining later syncs cannot reconstruct that starting state.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: compaction saves the transport pace but discards stateful input history
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/playerOps.ts

<!-- done: 7 findings, files read: 3 -->
