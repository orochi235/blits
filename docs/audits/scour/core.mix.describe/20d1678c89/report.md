# core.mix.describe: saturation

Repeated blind reviews of the area `core.mix.describe` (1 file, 121 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.97). The next defect should cost about $0.24. `skulkr scour report core.mix.describe` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.21 |    $0.21 |     1.1 |
|   2 | codex  |        2 |   2 |        3 |   3 |   0 |        4.5 |    1.5 |    50.0% | $0.19 |    $0.13 |     1.0 |
|   3 | codex  |        1 |   0 |        3 |   2 |   1 |        3.3 |    0.3 |    33.3% | $0.24 |    $0.21 |     1.5 |
|   4 | codex  |        1 |   0 |        3 |   1 |   2 |        3.2 |    0.2 |     8.6% | $0.26 |    $0.30 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        12 |        3 |        3.2 |    0.2 |    14.7% |       – |
| all sources | Chao2     |        12 |        3 |        4.0 |    0.2 |    14.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                            | where                                       | first | codex | severity |
|-----|-------------------------------------------------------------------|---------------------------------------------|------:|------:|----------|
| D1  | Placement snapshot drops fields provided by prototype getters     | src/engine/mix/describe.ts:11 (copy)        |     – |     0 | low      |
| D2  | An extra circular field on a placement makes describe throw       | src/engine/mix/describe.ts:11 (copy)        |     – |     0 | medium   |
| D3  | Seeking backward makes a previously qualified voice appear new    | src/engine/mix/describe.ts:23 (laneOf)      |     – |     0 | medium   |
| D4  | The outline omits a span child's earliest anchor                  | src/engine/mix/describe.ts:44 (outlineOf)   |     – |     0 | medium   |
| D5  | The outline omits channels declared with numeric keys             | src/engine/mix/describe.ts:71 (outlineOf)   |     1 |     2 | medium   |
| D6  | The outline omits the generated role shared by blend members      | src/engine/mix/describe.ts:85 (outlineOf)   |     2 |     1 | medium   |
| D7  | An empty placement is reported as a placement that sets the start | src/engine/mix/describe.ts:41 (placementOf) |     2 |     2 | low      |
