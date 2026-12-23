# core.time.transport.drive: saturation

Repeated blind reviews of the area `core.time.transport.drive` (2 files, 153 lines) at the frozen commit
`93931e9d64`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). The next defect should cost about $0.26. `skulkr scour report core.time.transport.drive` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.26 |    $0.13 |     1.4 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.23 |    $0.25 |     1.4 |
|   3 | codex  |        2 |   0 |        2 |   0 |   0 |        2.0 |    0.0 |     0.0% | $0.26 |    $0.38 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        2 |        2.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         6 |        2 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                               | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A sync can skip the history floor when a reverse ramp turns between frames                                             | src/engine/time/transport/drive.ts:38 (driven)      |     – |     0 | medium   |
| D2  | A seek listener can leave the drive anchored to a time before its own seek                                             | src/engine/time/transport/drive.ts:45 (driven)      |     – |     0 | medium   |
| D3  | drivenWhen predicts a future arrival time that the drive would never reach because it stops at the history floor first | src/engine/time/transport/drive.ts:118 (drivenWhen) |     – |     0 | medium   |
| D4  | A reverse rate write can skip waking another mix on the same transport                                                 | src/engine/time/transport/drive.ts:90 (steer)       |     – |     0 | medium   |
| D5  | Reverse playback stops at the memory boundary even after older history has been prepared                               | src/engine/time/transport/drive.ts:108 (driveFloor) |     – |     0 | medium   |
| D6  | A drive held at rate zero never reaches a pending voice's host start                                                   | src/engine/time/transport/drive.ts:49 (driven)      |     – |     0 | medium   |
| D7  | A zero-rate drive strands future tape calls recorded at the current mix time.                                          | src/engine/time/transport/drive.ts:62 (driven)      |     – |     0 | medium   |
| D8  | A host-time start misses the sync that first holds the drive at the history floor                                      | src/engine/time/transport/drive.ts:50 (driven)      |     1 |     3 | medium   |
| D9  | Retrying a failed held sync counts the same host interval twice                                                        | src/engine/time/transport/drive.ts:28 (driven)      |     1 |     3 | medium   |
