# rapier.frames: saturation

Repeated blind reviews of the area `rapier.frames` (6 files, 277 lines) at the frozen commit
`b624dd4612`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D17 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr scour report rapier.frames` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.23 |    $0.05 |     1.9 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.21 |    $0.06 |     2.0 |
|   3 | codex  |        4 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.23 |    $0.08 |     1.5 |
|   4 | codex  |        4 |   4 |       12 |   8 |   1 |       22.5 |   10.5 |    38.9% | $0.26 |    $0.08 |     1.9 |
|   5 | codex  |        4 |   3 |       15 |  10 |   2 |       35.0 |   20.0 |    39.5% | $0.35 |    $0.09 |     2.6 |
|   6 | codex  |        3 |   1 |       16 |  10 |   2 |       36.8 |   20.8 |    35.6% | $0.24 |    $0.10 |     1.5 |
|   7 | codex  |        4 |   0 |       16 |   8 |   3 |       25.1 |    9.1 |    23.7% | $0.22 |    $0.11 |     1.3 |
|   8 | codex  |        3 |   1 |       17 |   9 |   2 |       34.7 |   17.7 |    25.6% | $0.24 |    $0.12 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       13.0 |    4.0 |    25.3% |       – |
| all sources | Chao2     |         8 |       17 |        8.0 |   17.7 |    25.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                                                            | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Authored voices from unreachable futures stay tracked forever                                      | packages/rapier/src/holds.ts:88 (Authored.hold)                                                  |     1 |     3 | medium   |
| D2  | Changing a held pose while paused changes its calculated release speed                             | packages/rapier/src/holds.ts:126 (Authored.hold)                                                 |     1 |     3 | medium   |
| D3  | A frame on the tolerance boundary masks a frame at the requested time                              | packages/rapier/src/frames.ts:72 (FrameLog.has)                                                  |     1 |     3 | low      |
| D4  | Paged history discards physics inputs for tape branches still reachable through the store          | packages/rapier/src/frames.ts:104 (FrameLog.forget)                                              |     1 |     1 | medium   |
| D5  | Branches with the same first call time share one physics frame-log key                             | packages/rapier/src/frames.ts:84 (FrameLog.stash)                                                |     1 |     2 | medium   |
| D6  | A frame just before a fixed-step boundary can supply the next frame's force                        | packages/rapier/src/frames.ts:58 (FrameLog.at)                                                   |     2 |     1 | medium   |
| D7  | Replaying from inside a long frame overwrites inputs for steps before the seek point               | packages/rapier/src/frames.ts:125 (FrameLog.record)                                              |     2 |     1 | medium   |
| D8  | Sustained slow motion never establishes a held body's velocity.                                    | packages/rapier/src/holds.ts:125 (Authored.hold)                                                 |     3 |     1 | low      |
| D9  | Switching branches with the same first timestamp leaves the wrong control history selected         | packages/rapier/src/tape.ts:44 (madeSince)                                                       |     – |     0 | medium   |
| D10 | Replaying a long tape scans and allocates the entire remaining future every frame.                 | packages/rapier/src/tape.ts:11 (standOf)                                                         |     – |     0 | medium   |
| D11 | On a tape that implements only the public interface, branch changes can lose their recorded pushes | packages/rapier/src/tape.ts:50 (madeSince)                                                       |     – |     0 | medium   |
| D12 | Wrapping an already wrapped physics store drops the outer worlds' frame records on load            | packages/rapier/src/store.ts:26 (physicsStore)                                                   |     – |     0 | medium   |
| D13 | A store load can restore frames into a world closed during the load                                | packages/rapier/src/store.ts:40 (physicsStore.load)                                              |     – |     0 | medium   |
| D14 | Non-unit 3D facing keys produce incorrect intermediate rotation                                    | packages/rapier/src/channels.ts:60 (kinematic3.facing)                                           |     – |     0 | low      |
| D15 | A store load still in flight can restore the future that a seek cut off                            | packages/rapier/src/store.ts:45 (physicsStore.load)                                              |     – |     0 | medium   |
| D16 | The physics store drops scoped host input records that have nothing to do with physics             | packages/rapier/src/store.ts:47 (physicsStore.load)                                              |     – |     0 | low      |
| D17 | Restored paused holds stop aging out while the mix stays paused                                    | packages/rapier/src/frames.ts:84 (FrameLog.restore)                                              |     4 |     5 | medium   |
| D18 | Finished authored voices stay strongly retained after paging                                       | packages/rapier/src/holds.ts:97 (Authored.hold)                                                  |     4 |     1 | medium   |
| D19 | Hold records on superseded futures remain in memory after a branch cut                             | packages/rapier/src/frames.ts:159 (FrameLog.cutAfter)                                            |     4 |     1 | medium   |
| D20 | A tape without stable IDs or branch notifications can replay the wrong branch's inputs             | packages/rapier/src/tape.ts:72 (madeSince)                                                       |     4 |     3 | medium   |
| D21 | A store load can reinstall an older copy of a branch even when it sees the replacement             | packages/rapier/src/frames.ts:87 (FrameLog.restore)                                              |     5 |     1 | medium   |
| D22 | Replaying a host call accumulates obsolete authored voice handles                                  | packages/rapier/src/holds.ts:97 (Authored.hold)                                                  |     5 |     1 | medium   |
| D23 | The kinematic channel table gives the wrong blend rules for both kinematic2 and kinematic3         | packages/rapier/src/channels.ts:53 (kinematic2), packages/rapier/src/channels.ts:65 (kinematic3) |     5 |     2 | low      |
| D24 | Resuming inside a recorded frame rewrites the inputs of physics steps before the resume point      | packages/rapier/src/frames.ts:218 (FrameLog.record)                                              |     6 |     3 | high     |
| D25 | An authored cue replayed after seeking before it can stay parked throughout playback               | packages/rapier/src/holds.ts:81 (Authored.hold)                                                  |     8 |     1 | medium   |
