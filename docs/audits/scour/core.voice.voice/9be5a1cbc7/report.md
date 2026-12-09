# core.voice.voice: saturation

Repeated blind reviews of the area `core.voice.voice` (2 files, 981 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next defect would cost about $0.34, over the limit of $0.34 (4× the $0.08 going rate). The next defect should cost about $0.34. `skulkr scour report core.voice.voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.25 |    $0.05 |     1.7 |
|   2 | codex  |        7 |   5 |       10 |   9 |   1 |       19.0 |    9.0 |    66.9% | $0.34 |    $0.06 |     2.1 |
|   3 | codex  |        5 |   1 |       11 |   7 |   3 |       16.4 |    5.4 |    30.6% | $0.43 |    $0.09 |     2.7 |
|   4 | codex  |        4 |   2 |       13 |   9 |   1 |       26.5 |   13.5 |    41.9% | $0.70 |    $0.13 |     3.5 |
|   5 | codex  |        4 |   1 |       14 |   9 |   2 |       30.2 |   16.2 |    33.8% | $0.60 |    $0.17 |     3.1 |
|   6 | codex  |        3 |   2 |       16 |  11 |   2 |       41.2 |   25.2 |    38.0% | $0.55 |    $0.18 |     2.8 |
|   7 | codex  |        5 |   2 |       18 |  13 |   2 |       54.2 |   36.2 |    39.9% | $0.51 |    $0.19 |     2.9 |
|   8 | codex  |        6 |   4 |       22 |  16 |   3 |       59.3 |   37.3 |    41.0% | $0.60 |    $0.18 |     3.1 |
|   9 | codex  |        6 |   1 |       23 |  15 |   4 |       48.0 |   25.0 |    32.7% | $0.66 |    $0.20 |     3.3 |
|  10 | codex  |        6 |   0 |       23 |  13 |   5 |       38.2 |   15.2 |    24.4% | $0.57 |    $0.23 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |       11 |       16.6 |    5.6 |    24.5% |       – |
| all sources | Chao2     |        10 |       23 |       10.0 |   15.2 |    24.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                 | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Nested keep initializers restore one another's state from a history store                               | src/engine/voice/setting.ts:20 (keeping)              |     1 |     9 | medium   |
| D2  | History restores reverse-frozen voices as live                                                          | src/engine/voice/voice.ts:728 (Voice.stateAt)         |     1 |     7 | medium   |
| D3  | Restoring a span child's controls leaves its future skip flag in effect                                 | src/engine/voice/voice.ts:529 (Voice.take)            |     1 |     3 | medium   |
| D4  | Pausing at the start edge wakes a child that has already faded out                                      | src/engine/voice/voice.ts:748 (Voice.quietAt)         |     1 |     1 | medium   |
| D5  | A reversing ramp shows a voice before it reaches its passes                                             | src/engine/voice/voice.ts:811 (Voice.hidesPast)       |     1 |     1 | medium   |
| D6  | Reading ahead can move a live subject's sleeping fade.                                                  | src/engine/voice/voice.ts:865 (Voice.copy)            |     2 |     2 | medium   |
| D7  | A numeric channel key throws when its patch is cued.                                                    | src/engine/voice/voice.ts:137 (written)               |     2 |     1 | medium   |
| D8  | Consuming restored keep state can mutate the history store's record.                                    | src/engine/voice/setting.ts:20 (keeping)              |     2 |     1 | medium   |
| D9  | Replaying a parked cue can read subject records from its discarded future.                              | src/engine/voice/voice.ts:559 (Voice.park)            |     2 |     2 | medium   |
| D10 | Hit booking loses the crossing time when both a child and its owner run backward.                       | src/engine/voice/voice.ts:673 (Voice.timeAt)          |     2 |     1 | medium   |
| D11 | A pending voice configured to freeze before its start can display a middle frame before it starts.      | src/engine/voice/voice.ts:823 (Voice.shownTime)       |     3 |     1 | medium   |
| D12 | A forward projection loses a subject's fade when the live mix finishes that fade                        | src/engine/voice/voice.ts:918 (Voice.copy)            |     4 |     2 | medium   |
| D13 | A paused child gets a false end mark when its owner reverses                                            | src/engine/voice/voice.ts:730 (Voice.endsAt)          |     4 |     1 | medium   |
| D14 | Projecting across an owner's completion can lose the owner's coast mark                                 | src/engine/voice/voice.ts:507 (Voice.play)            |     5 |     1 | medium   |
| D15 | A cue's initial seek is ignored while a pending voice is set to freeze before its start                 | src/engine/voice/voice.ts:841 (readsHeldClock)        |     6 |     2 | medium   |
| D16 | Seeking back to a paused opening frame restores the voice without its frozen state                      | src/engine/voice/voice.ts:761 (stateAt)               |     6 |     1 | medium   |
| D17 | Fixed-step elapsed and pass are computed from a clock that may not have been active                     | src/engine/voice/setting.ts:141 (VoiceSetting.settle) |     7 |     4 | medium   |
| D18 | History freezes a reversing owner while it still holds a child                                          | src/engine/voice/voice.ts:777 (Voice.stateAt)         |     7 |     1 | medium   |
| D19 | Restoring a kept value skips the initialization of other owners nested inside it                        | src/engine/voice/setting.ts:40 (keeping)              |     8 |     1 | medium   |
| D20 | The Setting elapsed contract documents a different fixed-step clock from the one settle uses            | src/engine/voice/setting.ts:139 (VoiceSetting.settle) |     8 |     3 | low      |
| D21 | Parking a voice clears its records but leaves their paging keys behind                                  | src/engine/voice/voice.ts:603 (Voice.park)            |     8 |     1 | medium   |
| D22 | Pausing a backward voice above its last pass can mark it finished before it starts playing              | src/engine/voice/voice.ts:741 (Voice.endsAt)          |     8 |     1 | medium   |
| D23 | A probe nested inside a patch's keep initializer switches the outer patch's keep to a different subject | src/engine/voice/setting.ts:15 (keeping)              |     9 |     2 | medium   |
