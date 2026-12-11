# rapier.frames: saturation

Repeated blind reviews of the area `rapier.frames` (2 files, 277 lines) at the frozen commit
`b624dd4612`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report rapier.frames` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.23 |    $0.05 |     1.9 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.21 |    $0.06 |     2.0 |
|   3 | codex  |        4 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.23 |    $0.08 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         3 |        8 |        3.0 |    2.0 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                               | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Authored voices from unreachable futures stay tracked forever                                      | packages/rapier/src/holds.ts:88 (Authored.hold)     |     1 |     3 | medium   |
| D2  | Changing a held pose while paused changes its calculated release speed                             | packages/rapier/src/holds.ts:126 (Authored.hold)    |     1 |     3 | medium   |
| D3  | A frame on the tolerance boundary masks a frame at the requested time                              | packages/rapier/src/frames.ts:72 (FrameLog.has)     |     1 |     3 | low      |
| D4  | Paged history discards physics inputs for tape branches still reachable through the store          | packages/rapier/src/frames.ts:104 (FrameLog.forget) |     1 |     1 | medium   |
| D5  | Branches with the same first call time share one physics frame-log key                             | packages/rapier/src/frames.ts:84 (FrameLog.stash)   |     1 |     2 | medium   |
| D6  | A frame just before a fixed-step boundary can supply the next frame's force                        | packages/rapier/src/frames.ts:58 (FrameLog.at)      |     2 |     1 | medium   |
| D7  | Replaying from inside a long frame overwrites inputs for steps before the seek point               | packages/rapier/src/frames.ts:125 (FrameLog.record) |     2 |     1 | medium   |
| D8  | Sustained slow motion never establishes a held body's velocity.                                    | packages/rapier/src/holds.ts:125 (Authored.hold)    |     3 |     1 | low      |
| D9  | Switching branches with the same first timestamp leaves the wrong control history selected         | packages/rapier/src/tape.ts:44 (madeSince)          |     – |     0 | medium   |
| D10 | Replaying a long tape scans and allocates the entire remaining future every frame.                 | packages/rapier/src/tape.ts:11 (standOf)            |     – |     0 | medium   |
| D11 | On a tape that implements only the public interface, branch changes can lose their recorded pushes | packages/rapier/src/tape.ts:50 (madeSince)          |     – |     0 | medium   |
