# core.time.transport.pace: saturation

Repeated blind reviews of the area `core.time.transport.pace` (3 files, 469 lines) at the frozen commit
`78b630050d`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.37. `skulkr scour report core.time.transport.pace` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.46 |    $0.11 |     5.5 |
|   2 | codex  |        4 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.47 |    $0.19 |     4.5 |
|   3 | codex  |        3 |   1 |        6 |   2 |   3 |        6.4 |    0.4 |     7.3% | $0.44 |    $0.23 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       12 |       17.0 |    5.0 |    23.8% |       – |
| all sources | Chao2     |         6 |       12 |        3.0 |    5.0 |    23.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A canceled clock edit can still reanchor a voice at the next wake                                                      | src/engine/time/transport/doze.ts:74 (wakeVoice)       |     – |     0 | medium   |
| D2  | A sync can skip the history floor when a reverse ramp turns between frames                                             | src/engine/time/transport/drive.ts:38 (driven)         |     – |     0 | medium   |
| D3  | A seek listener can leave the drive anchored to a time before its own seek                                             | src/engine/time/transport/drive.ts:45 (driven)         |     – |     0 | medium   |
| D4  | drivenWhen predicts a future arrival time that the drive would never reach because it stops at the history floor first | src/engine/time/transport/drive.ts:118 (drivenWhen)    |     – |     0 | medium   |
| D5  | A reverse rate write can skip waking another mix on the same transport                                                 | src/engine/time/transport/drive.ts:90 (steer)          |     – |     0 | medium   |
| D6  | Reverse playback stops at the memory boundary even after older history has been prepared                               | src/engine/time/transport/drive.ts:108 (driveFloor)    |     – |     0 | medium   |
| D7  | A drive held at rate zero never reaches a pending voice's host start                                                   | src/engine/time/transport/drive.ts:49 (driven)         |     – |     0 | medium   |
| D8  | Replaying multiple rate writes from one sleep moves the voice to the wrong elapsed time.                               | src/engine/time/transport/doze.ts:36 (doze)            |     – |     0 | medium   |
| D9  | A sleeping motion edit can replay in the opposite order from live playback                                             | src/engine/time/transport/doze.ts:109 (wakeMotions)    |     – |     0 | medium   |
| D10 | Waking a sleeping voice rewrites the pose of a frame already read.                                                     | src/engine/time/transport/doze.ts:81 (wakeVoice)       |     – |     0 | medium   |
| D11 | Resuming a paused clock rewrites retained announcements from the pause                                                 | src/engine/time/transport/pace.ts:198 (Pace.firstKept) |     1 |     2 | medium   |
| D12 | A bare transport can answer an old timestamp for a time ahead of its reverse clock                                     | src/engine/time/transport/pace.ts:96 (Pace.timeOf)     |     1 |     3 | medium   |
| D13 | An unseen staggered subject can wait an extra stagger interval after a sleeping retarget                               | src/engine/time/transport/doze.ts:107 (wakeMotions)    |     1 |     2 | medium   |
| D14 | A sleeping child clock write takes effect too early when its owner rewinds                                             | src/engine/time/transport/doze.ts:67 (wakeVoice)       |     1 |     2 | medium   |
| D15 | The pace log grows indefinitely while a paused transport is repeatedly rebased.                                        | src/engine/time/transport/pace.ts:178 (Pace.hold)      |     2 |     1 | medium   |
| D16 | A zero-rate drive strands future tape calls recorded at the current mix time.                                          | src/engine/time/transport/drive.ts:62 (driven)         |     3 |     1 | medium   |
