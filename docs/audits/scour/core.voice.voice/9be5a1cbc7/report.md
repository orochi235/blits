# core.voice.voice: saturation

Repeated blind reviews of the area `core.voice.voice` (1 file, 981 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D25 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.28. `skulkr ledger report core.voice.voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.25 |    $0.05 |     1.7 |
|   2 | codex  |        7 |   5 |       10 |   9 |   1 |       19.0 |    9.0 |    66.9% | $0.34 |    $0.06 |     2.1 |
|   3 | codex  |        5 |   1 |       11 |   7 |   3 |       16.4 |    5.4 |    30.6% | $0.43 |    $0.09 |     2.7 |
|   4 | codex  |        4 |   2 |       13 |   9 |   2 |       28.2 |   15.2 |    41.3% | $0.70 |    $0.13 |     3.5 |
|   5 | codex  |        4 |   1 |       14 |   9 |   3 |       24.8 |   10.8 |    35.1% | $0.60 |    $0.17 |     3.1 |
|   6 | codex  |        3 |   2 |       16 |  11 |   3 |       32.8 |   16.8 |    39.7% | $0.55 |    $0.18 |     2.8 |
|   7 | codex  |        5 |   2 |       18 |  13 |   3 |       42.1 |   24.1 |    43.1% | $0.51 |    $0.19 |     2.9 |
|   8 | codex  |        6 |   4 |       22 |  16 |   4 |       50.0 |   28.0 |    43.9% | $0.60 |    $0.18 |     3.1 |
|   9 | codex  |        6 |   1 |       23 |  16 |   4 |       51.4 |   28.4 |    39.6% | $0.66 |    $0.20 |     3.3 |
|  10 | codex  |        6 |   0 |       23 |  14 |   5 |       40.6 |   17.6 |    30.2% | $0.57 |    $0.23 |     3.0 |
|  11 | codex  |        4 |   4 |       27 |  18 |   5 |       56.5 |   29.5 |    36.3% | $0.47 |    $0.21 |     2.8 |
|  12 | codex  |        4 |   3 |       30 |  20 |   6 |       60.6 |   30.6 |    37.2% | $0.57 |    $0.21 |     3.3 |
|  13 | codex  |        5 |   3 |       33 |  21 |   8 |       58.4 |   25.4 |    35.3% | $0.48 |    $0.20 |     2.8 |
|  14 | codex  |        3 |   2 |       35 |  23 |   7 |       70.1 |   35.1 |    37.2% | $0.58 |    $0.21 |     3.4 |
|  15 | codex  |        4 |   2 |       37 |  24 |   8 |       70.6 |   33.6 |    36.4% | $0.46 |    $0.21 |     2.6 |
|  16 | codex  |        4 |   2 |       39 |  26 |   7 |       84.3 |   45.3 |    37.5% | $0.59 |    $0.21 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       16 |       46.0 |   30.0 |    46.9% |       – |
| all sources | Chao2     |        16 |       39 |       16.0 |   45.3 |    37.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                 | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Nested keep initializers restore one another's state from a history store                               | src/engine/voice/setting.ts:20 (keeping)              |     1 |     9 | medium   |
| D2  | History restores reverse-frozen voices as live                                                          | src/engine/voice/voice.ts:728 (Voice.stateAt)         |     1 |     2 | medium   |
| D3  | Restoring a span child's controls leaves its future skip flag in effect                                 | src/engine/voice/voice.ts:529 (Voice.take)            |     1 |     3 | medium   |
| D4  | Pausing at the start edge wakes a child that has already faded out                                      | src/engine/voice/voice.ts:748 (Voice.quietAt)         |     1 |     1 | medium   |
| D5  | A reversing ramp shows a voice before it reaches its passes                                             | src/engine/voice/voice.ts:811 (Voice.hidesPast)       |     1 |     1 | medium   |
| D6  | Reading ahead can move a live subject's sleeping fade.                                                  | src/engine/voice/voice.ts:865 (Voice.copy)            |     2 |     1 | medium   |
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
| D24 | Replaying a cue can start a child before its anchored mix time                                          | src/engine/voice/voice.ts:748 (Voice.park)            |    11 |     1 | medium   |
| D25 | A fade makes a child waiting on an anchored start show early                                            | src/engine/voice/voice.ts:979 (Voice.unstarted)       |    11 |     5 | medium   |
| D26 | A reverse child shows its last frame before reaching it when an owner remap holds                       | src/engine/voice/voice.ts:1038 (Voice.hidesPastAt)    |    11 |     1 | medium   |
| D27 | A reverse-frozen child restores as live during an owner remap hold                                      | src/engine/voice/voice.ts:930 (Voice.stateAt)         |    11 |     1 | medium   |
| D28 | A rate ramp that will reverse hides a predictable natural exit from the mark index                      | src/engine/voice/voice.ts:882 (Voice.endsAt)          |    12 |     1 | medium   |
| D29 | A pending endless loop keeps the wrong opening behavior after its rate flips                            | src/engine/voice/voice.ts:841 (Voice.constructor)     |    12 |     2 | medium   |
| D30 | A projected rise forgets which subject records need their rest flags cleared                            | src/engine/voice/voice.ts:1158 (Voice.copy)           |    12 |     2 | medium   |
| D31 | A delayed backward cue freezes on the wrong frame while it waits to start                               | src/engine/voice/voice.ts:1066 (shownTime)            |    13 |     1 | medium   |
| D32 | A child that first shows during a fade disappears when its owner runs back past the child's start       | src/engine/voice/voice.ts:976 (unstarted)             |    13 |     1 | medium   |
| D33 | Seeking back keeps a voice marked stateful at a time before its first keep call                         | src/engine/voice/voice.ts:660 (take)                  |    13 |     3 | medium   |
| D34 | The runtime write check misses stray symbol keys in the first delta                                     | src/engine/voice/voice.ts:1202 (checkWrites)          |    14 |     1 | low      |
| D35 | Seeking back can freeze an owner that live playback keeps active                                        | src/engine/voice/voice.ts:935 (stateAt)               |    14 |     1 | medium   |
| D36 | A voice restored from history keeps stagger bounds from subjects it met only later                      | src/engine/voice/voice.ts:660 (Voice.take)            |    15 |     1 | medium   |
| D37 | Waking a fade rewrites its earlier history entry                                                        | src/engine/voice/voice.ts:1089 (Voice.note)           |    15 |     1 | medium   |
| D38 | A reverse remap plateau ends a child before it reaches its passes                                       | src/engine/voice/voice.ts:1031 (Voice.directionAt)    |    16 |     1 | medium   |
| D39 | Pausing a pending reverse voice makes it finish at its scheduled start                                  | src/engine/voice/voice.ts:866 (Voice.backs)           |    16 |     1 | medium   |
