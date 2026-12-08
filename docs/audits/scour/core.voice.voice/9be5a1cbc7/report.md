# core.voice.voice: saturation

Repeated blind reviews of the area `core.voice.voice` (2 files, 981 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.19. `skulkr scour report core.voice.voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.25 |    $0.05 |     1.7 |
|   2 | codex  |        7 |   5 |       10 |   9 |   1 |       19.0 |    9.0 |    66.9% | $0.34 |    $0.06 |     2.1 |
|   3 | codex  |        5 |   1 |       11 |   7 |   3 |       16.4 |    5.4 |    30.6% | $0.43 |    $0.09 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       11 |       16.4 |    5.4 |    30.6% |       – |
| all sources | Chao2     |         3 |       11 |        3.0 |    5.4 |    30.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Nested keep initializers restore one another's state from a history store                          | src/engine/voice/setting.ts:20 (keeping)        |     1 |     2 | medium   |
| D2  | History restores reverse-frozen voices as live                                                     | src/engine/voice/voice.ts:728 (Voice.stateAt)   |     1 |     2 | medium   |
| D3  | Restoring a span child's controls leaves its future skip flag in effect                            | src/engine/voice/voice.ts:529 (Voice.take)      |     1 |     3 | medium   |
| D4  | Pausing at the start edge wakes a child that has already faded out                                 | src/engine/voice/voice.ts:748 (Voice.quietAt)   |     1 |     1 | medium   |
| D5  | A reversing ramp shows a voice before it reaches its passes                                        | src/engine/voice/voice.ts:811 (Voice.hidesPast) |     1 |     1 | medium   |
| D6  | Reading ahead can move a live subject's sleeping fade.                                             | src/engine/voice/voice.ts:865 (Voice.copy)      |     2 |     1 | medium   |
| D7  | A numeric channel key throws when its patch is cued.                                               | src/engine/voice/voice.ts:137 (written)         |     2 |     1 | medium   |
| D8  | Consuming restored keep state can mutate the history store's record.                               | src/engine/voice/setting.ts:20 (keeping)        |     2 |     1 | medium   |
| D9  | Replaying a parked cue can read subject records from its discarded future.                         | src/engine/voice/voice.ts:559 (Voice.park)      |     2 |     2 | medium   |
| D10 | Hit booking loses the crossing time when both a child and its owner run backward.                  | src/engine/voice/voice.ts:673 (Voice.timeAt)    |     2 |     1 | medium   |
| D11 | A pending voice configured to freeze before its start can display a middle frame before it starts. | src/engine/voice/voice.ts:823 (Voice.shownTime) |     3 |     1 | medium   |
