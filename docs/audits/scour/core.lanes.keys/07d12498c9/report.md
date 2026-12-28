# core.lanes.keys: saturation

Repeated blind reviews of the area `core.lanes.keys` (4 files, 965 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.47, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.47. `skulkr ledger report core.lanes.keys` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.54 |    $0.07 |     3.3 |
|   2 | codex  |        5 |   1 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.41 |    $0.11 |     2.6 |
|   3 | codex  |        4 |   0 |        9 |   5 |   0 |       15.7 |    6.7 |    23.5% | $0.51 |    $0.16 |     2.7 |
|   4 | codex  |        2 |   2 |       11 |   7 |   0 |       26.8 |   15.8 |    33.2% | $0.65 |    $0.19 |     3.1 |
|   5 | codex  |        2 |   1 |       12 |   7 |   1 |       20.4 |    8.4 |    31.1% | $0.63 |    $0.23 |     2.8 |
|   6 | codex  |        3 |   1 |       13 |   7 |   1 |       21.8 |    8.8 |    27.6% | $0.77 |    $0.27 |     4.2 |
|   7 | codex  |        4 |   4 |       17 |  11 |   1 |       40.6 |   23.6 |    38.1% | $0.54 |    $0.24 |     3.9 |
|   8 | codex  |        3 |   2 |       19 |  12 |   2 |       50.5 |   31.5 |    37.0% | $0.57 |    $0.24 |     3.8 |
|   9 | codex  |        2 |   0 |       19 |  11 |   2 |       45.9 |   26.9 |    31.9% | $0.56 |    $0.27 |     3.8 |
|  10 | codex  |        2 |   1 |       20 |  12 |   2 |       52.4 |   32.4 |    33.1% | $0.55 |    $0.29 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        7 |       10.8 |    3.8 |    40.1% |       – |
| all sources | Chao2     |        10 |       20 |       10.0 |   32.4 |    33.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A thrown fill can be reused as a completed fill                                                         | src/engine/lanes/keys/fill.ts:61 (fillAll)                                                             |     1 |     3 | medium   |
| D2  | A fade that hits weight one early makes other subjects skip their fades                                 | src/engine/lanes/keys/fill.ts:244 (reset)                                                              |     1 |     3 | medium   |
| D3  | A silent non-role keys lane still runs its easing                                                       | src/engine/lanes/keys/keyfill.ts:63 (runKeys)                                                          |     1 |     3 | medium   |
| D4  | Packed crowds retain a custom easing result across frames at the same phase                             | src/engine/lanes/keys/keyrows.ts:139 (KeyRows.fold)                                                    |     1 |     3 | medium   |
| D5  | A prime stride of two makes a busy lane alternate between resting and waking                            | src/engine/lanes/keys/fill.ts:145 (pace)                                                               |     1 |     1 | low      |
| D6  | Signal evaluation can give a bounded crowd voice weight outside its bound                               | src/engine/lanes/keys/fill.ts:208 (signalled)                                                          |     1 |     1 | medium   |
| D7  | A keys crowd signal sees time since the last general read instead of its last fill                      | src/engine/lanes/keys/fill.ts:208 (signalled)                                                          |     1 |     1 | medium   |
| D8  | Motion deltas lose a channel named __proto__                                                            | src/engine/lanes/keys/moved.ts:38 (moved)                                                              |     1 |     1 | low      |
| D9  | Packed keys rows ignore a numeric channel's configured interpolation.                                   | src/engine/lanes/keys/keyrows.ts:84 (KeyRows.add), src/engine/lanes/keys/keyrows.ts:165 (KeyRows.fold) |     2 |     1 | low      |
| D10 | A fill that throws partway clears the last probed weight of subjects it never reached                   | src/engine/lanes/keys/fill.ts:59 (fillAll)                                                             |     4 |     1 | medium   |
| D11 | Crowd vector keys ignore the channel's configured interpolation                                         | src/engine/lanes/keys/keyrows.ts:89 (KeyRows.add)                                                      |     4 |     3 | medium   |
| D12 | Constant-weight keys skip the fold for vectors that mix angle and non-additive axes                     | src/engine/lanes/keys/keyfill.ts:139 (unplain)                                                         |     5 |     2 | medium   |
| D13 | A weight signal advances twice on the probe that takes its keys voice off lanes                         | src/engine/lanes/keys/fill.ts:218 (signalled)                                                          |     6 |     1 | medium   |
| D14 | Packed key rows ease through exact interior stops instead of landing on the stop's value                | src/engine/lanes/keys/keyrows.ts:200 (KeyRows.search)                                                  |     7 |     4 | medium   |
| D15 | Packed crowd rows reuse custom easing results across different signal reads                             | src/engine/lanes/keys/keyrows.ts:147 (KeyRows.fold)                                                    |     7 |     2 | medium   |
| D16 | A keys easing that throws still advances the lane signal's sample time                                  | src/engine/lanes/keys/fill.ts:227 (signalled)                                                          |     7 |     1 | medium   |
| D17 | A throwing lane patch can leave one subject's kept state shared with other subjects                     | src/engine/lanes/keys/fill.ts:549 (call)                                                               |     7 |     1 | medium   |
| D18 | A lane fill that throws keeps its strong references to subjects, so they are retained after the failure | src/engine/lanes/keys/fill.ts:123 (fillAll)                                                            |     8 |     1 | low      |
| D19 | A keys fill changes the replacement band for subjects the caller skipped                                | src/engine/lanes/keys/keyfill.ts:89 (runKeys)                                                          |     8 |     1 | medium   |
| D20 | Projecting an unread motion subject installs its first live stretch                                     | src/engine/lanes/keys/moved.ts:40 (moved)                                                              |    10 |     1 | medium   |
