# core.lanes.crowd.sample: saturation

Repeated blind reviews of the area `core.lanes.crowd.sample` (2 files, 690 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next defect would cost about $0.36, over the limit of $0.28 (4× the $0.07 going rate). The next defect should cost about $0.36. `skulkr scour report core.lanes.crowd.sample` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.45 |    $0.09 |     2.6 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.51 |    $0.14 |     3.4 |
|   3 | codex  |        5 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.30 |    $0.16 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        8 |       10.0 |    2.0 |    21.3% |       – |
| all sources | Chao2     |         3 |        8 |        3.0 |    2.0 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Crowd law cache keeps every setting used by retired voices                    | src/engine/lanes/crowd/rows.ts:294 (lawKeyed)    |     1 |     3 | medium   |
| D2  | The fast motion fill folds NaN from a signal as a weight                      | src/engine/lanes/crowd/sample.ts:203 (runMotion) |     1 |     3 | medium   |
| D3  | Joining a second voice of a motion patch stops refreshing the first crowd row | src/engine/lanes/crowd/rows.ts:278 (newRow)      |     1 |     2 | medium   |
| D4  | A regrouped voice that leaves lanes retains its retired crowd                 | src/engine/lanes/crowd/rows.ts:70 (regroup)      |     1 |     1 | medium   |
| D5  | Regroup can inherit idle status from a different set of channels              | src/engine/lanes/crowd/rows.ts:106 (join)        |     1 |     3 | medium   |
| D6  | Wide motion fills ignore a voice's explicit `within` bound                    | src/engine/lanes/crowd/sample.ts:86 (runMotion)  |     2 |     1 | medium   |
| D7  | A silent wide tween can reuse a sample it never contributed                   | src/engine/lanes/crowd/sample.ts:148 (runMotion) |     2 |     1 | medium   |
| D8  | A zero-weight lane probe can cache a motion sample it never read.             | src/engine/lanes/crowd/sample.ts:343 (settle)    |     3 |     1 | medium   |
