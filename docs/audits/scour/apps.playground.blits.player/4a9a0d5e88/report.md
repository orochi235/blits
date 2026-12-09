# apps.playground.blits.player: saturation

Repeated blind reviews of the area `apps.playground.blits.player` (3 files, 623 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.19. `skulkr scour report apps.playground.blits.player` rewrites this file from the ledger.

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

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         5 |       22 |        5.0 |    3.9 |     9.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Changing a level while playback is paused leaves the stage and plots stale                    | apps/playground/src/blits/player.ts:347 (setLevel)        |     1 |     4 | medium   |
| D2  | A failed pull can replace only part of the last good frame                                    | apps/playground/src/blits/player.ts:46 (tryPull)          |     1 |     5 | medium   |
| D3  | An invalid backward seek rebuilds the player and reports success                              | apps/playground/src/blits/player.ts:194 (seek)            |     1 |     5 | low      |
| D4  | Rebuild after a native backward seek can jump the playhead forward                            | apps/playground/src/blits/player.ts:466 (seekBack)        |     1 |     1 | high     |
| D5  | Rebuild loses a rate change that the native tape replayed                                     | apps/playground/src/blits/player.ts:493 (cutOps)          |     1 |     4 | medium   |
| D6  | Seeking forward during a speed ramp makes the next lap ramp too slowly                        | apps/playground/src/blits/player.ts:477 (ramping)         |     1 |     4 | medium   |
| D7  | A frame after a host stall can mistake a debug hold for ordinary playback                     | apps/playground/src/blits/player.ts:377 (apply)           |     1 |     2 | medium   |
| D8  | Immediate live controls leave a paused stage showing its old pose                             | apps/playground/src/blits/player.ts:297 (live)            |     1 |     2 | medium   |
| D9  | Picking a subject bypasses the frame reader's error handling                                  | apps/playground/src/blits/player.ts:547 (record)          |     1 |     3 | medium   |
| D10 | The read-back panel can throw before displaying a captured read error                         | apps/playground/src/blits/readBack.ts:44 (restOf)         |     1 |     2 | low      |
| D11 | A held score accumulates replay operations if its frame callback is throttled                 | apps/playground/src/blits/player.ts:415 (popHeld)         |     1 |     1 | low      |
| D12 | A large trace-ahead value can block the playground on every frame                             | apps/playground/src/blits/readBack.ts:29 (traceAhead)     |     1 |     4 | medium   |
| D13 | A backward panel seek makes subsequent rebuilds discard the latest playback branch.           | apps/playground/src/blits/player.ts:505 (replay)          |     2 |     3 | medium   |
| D14 | An unrelated solo failure suppresses the full mix's error.                                    | apps/playground/src/blits/player.ts:450 (pull)            |     2 |     1 | low      |
| D15 | A sync after a stall can make a still-held panel clock trigger a loop.                        | apps/playground/src/blits/follow.ts:16 (movedElsewhere)   |     2 |     3 | medium   |
| D16 | A panel hold drops the last advancing frame from the replay log.                              | apps/playground/src/blits/player.ts:414 (popHeld)         |     2 |     2 | medium   |
| D17 | Player teardown leaves its booker and pending bookings attached.                              | apps/playground/src/blits/player.ts:163 (list)            |     2 |     3 | low      |
| D18 | The player's operation log grows on every moving frame.                                       | apps/playground/src/blits/player.ts:409 (Player.apply)    |     3 |     1 | medium   |
| D19 | A loop can cancel a ramp set in the debug panel.                                              | apps/playground/src/blits/player.ts:212 (Player.lap)      |     3 |     1 | medium   |
| D20 | Scrubbing during a debug hold truncates the replay log before the seek takes effect.          | apps/playground/src/blits/player.ts:466 (Player.seekBack) |     3 |     2 | medium   |
| D21 | Score looping runs in the animation frame callback.                                           | apps/playground/src/blits/player.ts:208 (lap)             |     4 |     1 | low      |
| D22 | Rebuild can throw after the debugger holds the initial frame.                                 | apps/playground/src/blits/player.ts:418 (Player.popHeld)  |     5 |     1 | medium   |
| D23 | Both sends a boxed group's weight to a port the box does not have                             | apps/playground/src/blits/both.ts:54 (bothOf)             |     – |     0 | medium   |
| D24 | Boxing a group can erase its fault indicator.                                                 | apps/playground/src/blits/both.ts:25 (bothOf)             |     – |     0 | low      |
| D25 | Patch expressions do not contribute their signal dependencies to the flow.                    | apps/playground/src/blits/flow.ts:86 (flowOf)             |     – |     0 | medium   |
| D26 | Blend steps show the selector as each member's weight                                         | apps/playground/src/blits/flow.ts:88 (flowOf)             |     – |     0 | medium   |
| D27 | Both leaves a grouped voice's processing steps outside its group                              | apps/playground/src/blits/both.ts:25 (bothOf)             |     – |     0 | low      |
| D28 | Group weight tracks keep a subject's strength after the last child contributing to it leaves  | apps/playground/src/blits/course.ts:105 (weighing)        |     – |     0 | medium   |
| D29 | The course erases a pending owner's weight even when a frozen child uses it                   | apps/playground/src/blits/course.ts:105 (weighing)        |     – |     0 | medium   |
| D30 | A group weight track drops a recorded positive weight when its only child sits at zero weight | apps/playground/src/blits/course.ts:117 (weighing)        |     – |     0 | medium   |
| D31 | Color tracks parse valid CSS backdrop colors as the wrong underlay                            | apps/playground/src/blits/course.ts:154 (tracing)         |     – |     0 | medium   |
