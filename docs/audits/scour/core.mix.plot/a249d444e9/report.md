# core.mix.plot: saturation

Repeated blind reviews of the area `core.mix.plot` (2 files, 149 lines) at the frozen commit
`a249d444e9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.0%). The next defect should cost about $0.22. `skulkr scour report core.mix.plot` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.26 |    $0.05 |     1.5 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.17 |    $0.06 |     1.4 |
|   3 | codex  |        4 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.22 |    $0.08 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       10 |       15.2 |    5.2 |    18.0% |       – |
| all sources | Chao2     |         6 |       10 |        3.0 |    5.2 |    18.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                                                                                                                   | first | codex | severity |
|-----|-------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Placement snapshot drops fields provided by prototype getters                 | src/engine/mix/describe.ts:11 (copy)                                                                                                    |     1 |     3 | low      |
| D2  | An extra circular field on a placement makes describe throw                   | src/engine/mix/describe.ts:11 (copy)                                                                                                    |     1 |     3 | medium   |
| D3  | Seeking backward makes a previously qualified voice appear new                | src/engine/mix/describe.ts:23 (laneOf)                                                                                                  |     – |     0 | medium   |
| D4  | The outline omits a span child's earliest anchor                              | src/engine/mix/describe.ts:44 (outlineOf)                                                                                               |     – |     0 | medium   |
| D5  | A dropped mix still accepts position mutations.                               | src/engine/mix/plot.ts:16 (plot), src/engine/mix/plot.ts:47 (place), src/engine/mix/plot.ts:66 (moved), src/engine/mix/plot.ts:77 (put) |     1 |     1 | medium   |
| D6  | Replotting live objects accumulates obsolete finalizer registrations.         | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     1 |     2 | medium   |
| D7  | Placing a subject after the plotted list can give it an unwritten position.   | src/engine/mix/plot.ts:50 (place)                                                                                                       |     1 |     3 | medium   |
| D8  | Replotting can apply a cached finder hit to a different subject               | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     2 |     1 | medium   |
| D9  | Putting a new subject into a cell can leave it absent from bounded lane reads | src/engine/mix/plot.ts:86 (put)                                                                                                         |     2 |     1 | medium   |
| D10 | The initial plot clips around weights that read another mix's positions.      | src/engine/mix/plot.ts:61 (placesOf)                                                                                                    |     3 |     1 | medium   |
