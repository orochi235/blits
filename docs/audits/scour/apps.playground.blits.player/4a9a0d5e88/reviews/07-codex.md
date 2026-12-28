## Replay cancels an active ramp restored by a native seek
- where: apps/playground/src/blits/player.ts:452 (rememberSeekRate)
- scenario: Start a 1-to-3 speed ramp, play several frames into it, then use the default native seek to scrub back to an earlier point inside the ramp. The native transport restores the earlier instantaneous rate and remaining ramp. Because the rate differs from the pre-seek rate, the player adds an instantaneous rate write to its replay log. Editing the score now replays that write and leaves playback at constant speed instead of continuing the ramp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek correction records instantaneous rate without remaining ramp
- confidence: sure

## A debugger seek while paused is redrawn but omitted from replay
- where: apps/playground/src/blits/player.ts:582 (fresh)
- scenario: Pause the playground at 800 ms, seek the held debugger clock forward to 1200 ms, then edit the composition without resuming. The seek listener refreshes the stage, but does not log the landing. Rebuild plays from 800 to 1200 with an ordinary forward seek instead of reproducing how the debugger reached the displayed frame. In the backward case, seeking to 400 and then editing instead truncates the host log at 400, losing the prior branch the debugger rewound from.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: debugger landings enter the op log only through sync
- confidence: likely

## The stage uses future placement and level values while the debugger holds the score
- where: apps/playground/src/blits/player.ts:398 (apply)
- scenario: Use the README's time-dependent `place` expression or record a level move, then hold the debugger just before that move with the playground still playing. The player stages the time predicted from the animation timestamp, but the debugger supplies its own stationary timestamp to the transport. The player detects the mismatch and publishes the held playhead with the predicted placement and level still installed. A half-speed debugger hold similarly stages at the wrong time on each frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: staging runs only at the predicted time on sync
- confidence: sure

## Adding a voice can leave the full and solo color columns too short
- where: apps/playground/src/blits/player.ts:98 (constructor)
- scenario: Use a stacked color blend mode with four voices, then add a fifth through the editor. The edit rebuilds the existing player because the stage has stayed the same. The compiled channels now have space for five color layers, but the player's columns and scratch buffers still have space for four. Pulls fail and the stage keeps its old frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: column capacity is derived from the first build only
- confidence: sure

## Repeated debugger scrubbing within a short interval grows the replay log without bound
- where: apps/playground/src/blits/playerOps.ts:30 (foldHistory)
- scenario: Leave playback running with the debugger holding the playhead and alternate its position between 500 and 800 ms, letting a playback frame run after each seek. Each change logs another landing. Neither time gets old enough for the cutoff, and the held-frame coalescer only removes repeated stationary frames. The log and the work needed to replay it grow with the number of scrubs even though the score only visits the same interval.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: replay retention is bounded only by forward progress in score time
- confidence: sure

## Hidden-tab syncs enqueue redundant rebases while the debugger holds the transport
- where: apps/playground/src/blits/player.ts:124 (sync)
- scenario: Hold the transport in the debug panel and leave the player receiving throttled animation frames more than 250 ms apart. Each frame requests another rebase. The held transport queues each request for release, and the player's coalescing only removes its own log entries. The hold keeps an ever-growing queue and runs every redundant rebase when released.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stall recovery repeatedly requests a rebase that the debugger defers
- confidence: sure

## Authored placement animates in the player's frame loop
- where: apps/playground/src/blits/player.ts:596 (prepare)
- scenario: Use the playground README's `(s, t) => [s.col + Math.sin(t / 500), s.row]` placement. Every sync evaluates the motion at the projected time and writes subject positions directly. The movement advances outside blits' voices and cannot be inspected as voice motion in the panel, contrary to the repository's rule for demos and explainers.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts
- size: design
- cause: frame staging evaluates placement motion directly
- confidence: sure

## Folding the replay prefix erases authored input changes used by stateful patches
- where: apps/playground/src/blits/playerOps.ts:35 (foldHistory)
- scenario: Run a score with a spring driven by a recorded level, let it play far beyond its composition length using the debug panel, then edit the score. After folding, replay replaces the old frames with one seek. The player stages the recorded level only at the seek destination, so the spring is stepped toward that one value across the folded interval rather than seeing the earlier recorded level changes. It can start the retained interval in a different state. If the edit clamps playback to a time inside the folded prefix, replay instead skips the compacted seek and reconstructs that old playhead without the original input sequence.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: compact seek preserves clock state but discards frame-by-frame inputs
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/playerOps.ts

<!-- done: 8 findings, files read: 3 -->
