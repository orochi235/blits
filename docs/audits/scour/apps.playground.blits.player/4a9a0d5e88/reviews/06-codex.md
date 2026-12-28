## A debugger-held frame uses level and placement values from a later score time
- where: apps/playground/src/blits/player.ts:398 (Player.apply)
- scenario: Play a composition with recorded level automation or a time-dependent place expression, then hold its clock with the debug panel. The player stages the score time an ordinary sync would reach, but the held sync stays at the old time. The columns, level readout, and plots are read with the speculative values, even though the playhead shows the held time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: staging follows the predicted clock even after a different landing
- confidence: sure

## Rebuilding after scrubbing into a speed ramp stops the ramp
- where: apps/playground/src/blits/player.ts:452 (Player.rememberSeekRate)
- scenario: In live mode ramp playback speed from 1× to 2×, play past the ramp, and scrub back into its middle using Seek. The transport restores the intermediate speed and remaining ramp. The player logs an instantaneous write of the intermediate speed because it differed from the pre-seek speed. Editing the composition replays that write and cancels the restored ramp, so the score continues at the intermediate speed instead of reaching 2×.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek recording saves the restored rate without its remaining ramp
- confidence: sure

## Exact-end laps accumulate an unbounded replay prefix at time zero
- where: apps/playground/src/blits/player.ts:537 (Player.cutOps)
- scenario: Loop a score whose length matches a frame boundary, for example a 1000 ms score synced at integer timestamps 20 ms apart at 1×. Each lap seeks back to zero. The cut retains all earlier zero-time lap seeks and rate writes, and the new lap adds another pair. Over time the journal and the work done on the next edit grow with the number of laps. History folding never touches the prefix because the score clock stays within the composition's history window.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/playerOps.ts
- size: design
- cause: lap control operations survive every branch cut at the loop start
- confidence: sure

## Coalescing a paused frame before a rebase erases elapsed transport host time
- where: apps/playground/src/blits/playerOps.ts:50 (coalesceHold)
- scenario: Set speed to 0×, let an ordinary animation frame sync, and then let a background-tab gap trigger the stall rebase. The ordinary stationary sync advanced the transport's host clock, and the rebased sync excludes only the subsequent gap. Coalescing deletes the ordinary sync. On edit or replay, the rebase now excludes its elapsed time too, shifting when a composition's host-time announced marks are reached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equal score time is treated as equivalent across a host-clock rebase
- confidence: sure

## An edit loses speed changes that playback crossed again after a native rewind
- where: apps/playground/src/blits/player.ts:399 (Player.apply)
- scenario: Play at 1× through 300 ms, set 2×, play further, and scrub back to 200 ms using Seek. Resume with animation frames until the transport tape plays the 2× change again. Now edit the composition. The rewind cut the original rate operation from the player journal, and the sync that reapplied it records no rate operation. The rebuilt score resumes at 1× even though the transport was playing at 2× before the edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sync records clock landings without rate changes replayed by the tape
- confidence: sure

## Folding old frames breaks replay scrubs into the discarded prefix
- where: apps/playground/src/blits/playerOps.ts:30 (foldHistory)
- scenario: Use a composition with a slew weight driven by recorded level moves. Run the debug hold beyond the score end so the player has more than 120 frames older than its history cutoff. Free the hold, then scrub back by replay to a frame inside that discarded prefix, such as a frame partway through the slew. The original syncs are gone and replay reaches the time in one seek, staging only the destination input. It cannot reproduce the effect of the intermediate level values, which the replay scrub is documented to reproduce.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: history compaction replaces intermediate input-dependent frames with a seek
- confidence: sure

## Repeated blur and focus can grow the held-frame journal without bound
- where: apps/playground/src/blits/playerOps.ts:50 (coalesceHold)
- scenario: Leave the speed at 0× with Play on. Repeatedly blur the window for more than 250 ms, then focus it. The playback hook rebases on focus and Player.sync rebases again for the stall, so the journal receives two consecutive rebases before each stationary sync. Coalescing looks past only one rebase and misses the previous held frame. All of these entries remain at the same score time and never become eligible for folding.
- evidence: read
- severity: low
- fix:
- size: function
- cause: coalescing only looks past a single trailing rebase
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/playerOps.ts

<!-- done: 7 findings, files read: 3 -->
