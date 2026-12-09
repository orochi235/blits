# core.lanes.crowd.rows: saturation

Repeated blind reviews of the area `core.lanes.crowd.rows` (2 files, 741 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next defect would cost about $0.55, over the limit of $0.34 (4× the $0.08 going rate). The next defect should cost about $0.55. `skulkr scour report core.lanes.crowd.rows` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.66 |    $0.33 |     3.6 |
|   2 | codex  |        3 |   1 |        3 |   1 |   2 |        3.1 |    0.1 |     4.0% | $0.56 |    $0.41 |     3.6 |
|   3 | codex  |        3 |   2 |        5 |   3 |   1 |        6.0 |    1.0 |    28.1% | $0.59 |    $0.36 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       12 |       29.5 |   17.5 |    28.5% |       – |
| all sources | Chao2     |         6 |       12 |        3.0 |   17.5 |    28.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Crowd law cache keeps every setting used by retired voices                                       | src/engine/lanes/crowd/rows.ts:294 (lawKeyed)    |     – |     0 | medium   |
| D2  | The fast motion fill folds NaN from a signal as a weight                                         | src/engine/lanes/crowd/sample.ts:203 (runMotion) |     – |     0 | medium   |
| D3  | Joining a second voice of a motion patch stops refreshing the first crowd row                    | src/engine/lanes/crowd/rows.ts:278 (newRow)      |     1 |     2 | medium   |
| D4  | A regrouped voice that leaves lanes retains its retired crowd                                    | src/engine/lanes/crowd/rows.ts:70 (regroup)      |     – |     0 | medium   |
| D5  | Regroup can inherit idle status from a different set of channels                                 | src/engine/lanes/crowd/rows.ts:106 (join)        |     – |     0 | medium   |
| D6  | Wide motion fills ignore a voice's explicit `within` bound                                       | src/engine/lanes/crowd/sample.ts:86 (runMotion)  |     – |     0 | medium   |
| D7  | A silent wide tween can reuse a sample it never contributed                                      | src/engine/lanes/crowd/sample.ts:148 (runMotion) |     – |     0 | medium   |
| D8  | A zero-weight lane probe can cache a motion sample it never read.                                | src/engine/lanes/crowd/sample.ts:343 (settle)    |     – |     0 | medium   |
| D9  | A motion lane drops an arc subject's frozen first frame while a stagger is running               | src/engine/lanes/crowd/sample.ts:75 (runMotion)  |     1 |     3 | medium   |
| D10 | A refilled lane starts a motion for a subject that the caller never reads at positive weight     | src/engine/lanes/crowd/sample.ts:267 (move)      |     2 |     1 | medium   |
| D11 | Cueing a shared motion in a second mix leaves the first mix's crowd sampling an obsolete stretch | src/engine/lanes/crowd/rows.ts:302 (watchCrowd)  |     3 |     1 | medium   |
| D12 | A retained crowd motion patch keeps a discarded mix alive                                        | src/engine/lanes/crowd/rows.ts:302 (watchCrowd)  |     3 |     1 | medium   |
