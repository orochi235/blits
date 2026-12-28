# apps.playground.blits.player: saturation

Repeated blind reviews of the area `apps.playground.blits.player` (3 files, 623 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D32 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.16. `skulkr ledger report apps.playground.blits.player` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.34 |    $0.03 |     2.5 |
|   2 | codex  |       13 |   5 |       17 |   9 |   8 |       19.5 |    2.5 |    13.0% | $0.32 |    $0.04 |     2.4 |
|   3 | codex  |        8 |   3 |       20 |   9 |   9 |       23.0 |    3.0 |    13.6% | $0.19 |    $0.04 |     1.6 |
|   4 | codex  |       10 |   1 |       21 |   8 |   6 |       25.0 |    4.0 |    12.4% | $0.28 |    $0.05 |     2.3 |
|   5 | codex  |       12 |   1 |       22 |   7 |   5 |       25.9 |    3.9 |     9.4% | $0.24 |    $0.06 |     2.2 |
|   6 | codex  |        7 |   7 |       29 |  14 |   5 |       45.3 |   16.3 |    19.8% | $0.30 |    $0.06 |     2.6 |
|   7 | codex  |        8 |   6 |       35 |  18 |   7 |       54.8 |   19.8 |    22.8% | $0.31 |    $0.06 |     2.2 |
|   8 | codex  |        6 |   2 |       37 |  18 |   7 |       57.3 |   20.3 |    21.3% | $0.29 |    $0.06 |     2.1 |
|   9 | codex  |        9 |   2 |       39 |  15 |  12 |       47.3 |    8.3 |    14.7% | $0.29 |    $0.07 |     2.1 |
|  10 | codex  |        7 |   1 |       40 |  15 |  10 |       50.1 |   10.1 |    14.2% | $0.27 |    $0.07 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       18 |       23.1 |    5.1 |    16.5% |       – |
| all sources | Chao2     |        10 |       40 |       10.0 |   10.1 |    14.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                             | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------------|------:|------:|----------|
| D1  | Changing a level while playback is paused leaves the stage and plots stale                    | apps/playground/src/blits/player.ts:347 (setLevel)                |     1 |     4 | medium   |
| D2  | A failed pull can replace only part of the last good frame                                    | apps/playground/src/blits/player.ts:46 (tryPull)                  |     1 |     5 | medium   |
| D3  | An invalid backward seek rebuilds the player and reports success                              | apps/playground/src/blits/player.ts:194 (seek)                    |     1 |     5 | low      |
| D4  | Rebuild after a native backward seek can jump the playhead forward                            | apps/playground/src/blits/player.ts:466 (seekBack)                |     1 |     1 | high     |
| D5  | Rebuild loses a rate change that the native tape replayed                                     | apps/playground/src/blits/player.ts:493 (cutOps)                  |     1 |     4 | medium   |
| D6  | Seeking forward during a speed ramp makes the next lap ramp too slowly                        | apps/playground/src/blits/player.ts:477 (ramping)                 |     1 |     4 | medium   |
| D7  | A frame after a host stall can mistake a debug hold for ordinary playback                     | apps/playground/src/blits/player.ts:377 (apply)                   |     1 |     2 | medium   |
| D8  | Immediate live controls leave a paused stage showing its old pose                             | apps/playground/src/blits/player.ts:297 (live)                    |     1 |     2 | medium   |
| D9  | Picking a subject bypasses the frame reader's error handling                                  | apps/playground/src/blits/player.ts:547 (record)                  |     1 |     3 | medium   |
| D10 | The read-back panel can throw before displaying a captured read error                         | apps/playground/src/blits/readBack.ts:44 (restOf)                 |     1 |     2 | low      |
| D11 | A held score accumulates replay operations if its frame callback is throttled                 | apps/playground/src/blits/player.ts:415 (popHeld)                 |     1 |     1 | low      |
| D12 | A large trace-ahead value can block the playground on every frame                             | apps/playground/src/blits/readBack.ts:29 (traceAhead)             |     1 |     4 | medium   |
| D13 | A backward panel seek makes subsequent rebuilds discard the latest playback branch.           | apps/playground/src/blits/player.ts:505 (replay)                  |     2 |     3 | medium   |
| D14 | An unrelated solo failure suppresses the full mix's error.                                    | apps/playground/src/blits/player.ts:450 (pull)                    |     2 |     1 | low      |
| D15 | A sync after a stall can make a still-held panel clock trigger a loop.                        | apps/playground/src/blits/follow.ts:16 (movedElsewhere)           |     2 |     3 | medium   |
| D16 | A panel hold drops the last advancing frame from the replay log.                              | apps/playground/src/blits/player.ts:414 (popHeld)                 |     2 |     2 | medium   |
| D17 | Player teardown leaves its booker and pending bookings attached.                              | apps/playground/src/blits/player.ts:163 (list)                    |     2 |     3 | low      |
| D18 | The player's operation log grows on every moving frame.                                       | apps/playground/src/blits/player.ts:409 (Player.apply)            |     3 |     1 | medium   |
| D19 | A loop can cancel a ramp set in the debug panel.                                              | apps/playground/src/blits/player.ts:212 (Player.lap)              |     3 |     1 | medium   |
| D20 | Scrubbing during a debug hold truncates the replay log before the seek takes effect.          | apps/playground/src/blits/player.ts:466 (Player.seekBack)         |     3 |     2 | medium   |
| D21 | Score looping runs in the animation frame callback.                                           | apps/playground/src/blits/player.ts:208 (lap)                     |     4 |     1 | low      |
| D22 | Rebuild can throw after the debugger holds the initial frame.                                 | apps/playground/src/blits/player.ts:418 (Player.popHeld)          |     5 |     1 | medium   |
| D23 | Both sends a boxed group's weight to a port the box does not have                             | apps/playground/src/blits/both.ts:54 (bothOf)                     |     – |     0 | medium   |
| D24 | Boxing a group can erase its fault indicator.                                                 | apps/playground/src/blits/both.ts:25 (bothOf)                     |     – |     0 | low      |
| D25 | Patch expressions do not contribute their signal dependencies to the flow.                    | apps/playground/src/blits/flow.ts:86 (flowOf)                     |     – |     0 | medium   |
| D26 | Blend steps show the selector as each member's weight                                         | apps/playground/src/blits/flow.ts:88 (flowOf)                     |     – |     0 | medium   |
| D27 | Both leaves a grouped voice's processing steps outside its group                              | apps/playground/src/blits/both.ts:25 (bothOf)                     |     – |     0 | low      |
| D28 | Group weight tracks keep a subject's strength after the last child contributing to it leaves  | apps/playground/src/blits/course.ts:105 (weighing)                |     – |     0 | medium   |
| D29 | The course erases a pending owner's weight even when a frozen child uses it                   | apps/playground/src/blits/course.ts:105 (weighing)                |     – |     0 | medium   |
| D30 | A group weight track drops a recorded positive weight when its only child sits at zero weight | apps/playground/src/blits/course.ts:117 (weighing)                |     – |     0 | medium   |
| D31 | Color tracks parse valid CSS backdrop colors as the wrong underlay                            | apps/playground/src/blits/course.ts:154 (tracing)                 |     – |     0 | medium   |
| D32 | A debugger-held frame uses level and placement values from a later score time                 | apps/playground/src/blits/player.ts:398 (Player.apply)            |     6 |     5 | medium   |
| D33 | Rebuilding after scrubbing into a speed ramp stops the ramp                                   | apps/playground/src/blits/player.ts:452 (Player.rememberSeekRate) |     6 |     5 | medium   |
| D34 | Exact-end laps accumulate an unbounded replay prefix at time zero                             | apps/playground/src/blits/player.ts:537 (Player.cutOps)           |     6 |     3 | medium   |
| D35 | Coalescing a paused frame before a rebase erases elapsed transport host time                  | apps/playground/src/blits/playerOps.ts:50 (coalesceHold)          |     6 |     1 | medium   |
| D36 | An edit loses speed changes that playback crossed again after a native rewind                 | apps/playground/src/blits/player.ts:399 (Player.apply)            |     6 |     1 | medium   |
| D37 | Folding old frames breaks replay scrubs into the discarded prefix                             | apps/playground/src/blits/playerOps.ts:30 (foldHistory)           |     6 |     2 | medium   |
| D38 | Repeated blur and focus can grow the held-frame journal without bound                         | apps/playground/src/blits/playerOps.ts:50 (coalesceHold)          |     6 |     2 | low      |
| D39 | A debugger seek while paused is redrawn but omitted from the replay log                       | apps/playground/src/blits/player.ts:582 (fresh)                   |     7 |     2 | medium   |
| D40 | Adding a voice can leave the full and solo color columns too short                            | apps/playground/src/blits/player.ts:98 (constructor)              |     7 |     2 | medium   |
| D41 | Repeated debugger scrubbing within a short interval grows the replay log without bound        | apps/playground/src/blits/playerOps.ts:30 (foldHistory)           |     7 |     1 | low      |
| D42 | Hidden-tab syncs enqueue redundant rebases while the debugger holds the transport             | apps/playground/src/blits/player.ts:124 (sync)                    |     7 |     1 | low      |
| D43 | Authored placement animates in the player's frame loop instead of through blits               | apps/playground/src/blits/player.ts:596 (prepare)                 |     7 |     2 | medium   |
| D44 | Folding the replay prefix erases authored input changes used by stateful patches              | apps/playground/src/blits/playerOps.ts:35 (foldHistory)           |     7 |     3 | medium   |
| D45 | Releasing a slider with no recorded moves leaves its override active in the mix               | apps/playground/src/blits/player.ts:253 (Player.release)          |     8 |     3 | medium   |
| D46 | Debugger sync steps leave the paused playground on its old frame                              | apps/playground/src/blits/player.ts:579 (Player.fresh)            |     8 |     1 | medium   |
| D47 | A normal frame after a debugger seek is replayed as a jump                                    | apps/playground/src/blits/follow.ts:16 (movedElsewhere)           |     9 |     1 | medium   |
| D48 | A lap publishes plot history before restoring the preceding lap                               | apps/playground/src/blits/player.ts:182 (lap)                     |     9 |     1 | low      |
| D49 | Live timing offsets start a waiting group's ramp too early                                    | apps/playground/src/blits/player.ts:309 (liveRate)                |    10 |     1 | medium   |
