# core.lanes.keys: saturation

Repeated blind reviews of the area `core.lanes.keys` (4 files, 965 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next defect would cost about $0.33, over the limit of $0.28 (4× the $0.07 going rate). The next defect should cost about $0.33. `skulkr scour report core.lanes.keys` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.54 |    $0.07 |     3.3 |
|   2 | codex  |        5 |   1 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.41 |    $0.11 |     2.6 |
|   3 | codex  |        4 |   0 |        9 |   5 |   0 |       15.7 |    6.7 |    23.5% | $0.51 |    $0.16 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |       15.7 |    6.7 |    23.5% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    6.7 |    23.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                                                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A thrown fill can be reused as a completed fill                                    | src/engine/lanes/keys/fill.ts:61 (fillAll)                                                             |     1 |     3 | medium   |
| D2  | A fade that hits weight one early makes other subjects skip their fades            | src/engine/lanes/keys/fill.ts:244 (reset)                                                              |     1 |     3 | medium   |
| D3  | A silent non-role keys lane still runs its easing                                  | src/engine/lanes/keys/keyfill.ts:63 (runKeys)                                                          |     1 |     3 | medium   |
| D4  | Packed crowds retain a custom easing result across frames at the same phase        | src/engine/lanes/keys/keyrows.ts:139 (KeyRows.fold)                                                    |     1 |     3 | medium   |
| D5  | A prime stride of two makes a busy lane alternate between resting and waking       | src/engine/lanes/keys/fill.ts:145 (pace)                                                               |     1 |     1 | low      |
| D6  | Signal evaluation can give a bounded crowd voice weight outside its bound          | src/engine/lanes/keys/fill.ts:208 (signalled)                                                          |     1 |     1 | medium   |
| D7  | A keys crowd signal sees time since the last general read instead of its last fill | src/engine/lanes/keys/fill.ts:208 (signalled)                                                          |     1 |     1 | medium   |
| D8  | Motion deltas lose a channel named __proto__                                       | src/engine/lanes/keys/moved.ts:38 (moved)                                                              |     1 |     1 | low      |
| D9  | Packed keys rows ignore a numeric channel's configured interpolation.              | src/engine/lanes/keys/keyrows.ts:84 (KeyRows.add), src/engine/lanes/keys/keyrows.ts:165 (KeyRows.fold) |     2 |     1 | low      |
