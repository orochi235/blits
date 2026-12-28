# core.lanes.crowd.rows: saturation

Repeated blind reviews of the area `core.lanes.crowd.rows` (2 files, 741 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.54, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.54. `skulkr ledger report core.lanes.crowd.rows` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        2 |   2 |   0 |          – |      – |        – | $0.66 |    $0.33 |     3.6 |
|   2 | codex  |        3 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.56 |    $0.41 |     3.6 |
|   3 | codex  |        3 |   2 |        5 |   4 |   0 |        9.0 |    4.0 |    42.9% | $0.59 |    $0.36 |     3.1 |
|   4 | codex  |        2 |   2 |        7 |   6 |   0 |       18.3 |   11.3 |    58.8% | $0.57 |    $0.34 |     3.8 |
|   5 | codex  |        3 |   2 |        9 |   7 |   1 |       17.4 |    8.4 |    54.4% | $0.53 |    $0.32 |     3.8 |
|   6 | codex  |        1 |   1 |       10 |   8 |   1 |       21.7 |   11.7 |    58.6% | $0.55 |    $0.34 |     3.9 |
|   7 | codex  |        2 |   1 |       11 |   8 |   2 |       24.7 |   13.7 |    49.2% | $0.52 |    $0.36 |     3.4 |
|   8 | codex  |        2 |   0 |       11 |   7 |   2 |       21.7 |   10.7 |    38.1% | $0.47 |    $0.40 |     3.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        6 |        7.8 |    1.8 |    22.5% |       – |
| all sources | Chao2     |        11 |       18 |        8.0 |   22.7 |    30.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Crowd law cache keeps every setting used by retired voices                                       | src/engine/lanes/crowd/rows.ts:294 (lawKeyed)    |     – |     0 | medium   |
| D2  | The fast motion fill folds NaN from a signal as a weight                                         | src/engine/lanes/crowd/sample.ts:203 (runMotion) |     – |     0 | medium   |
| D3  | Joining a second voice of a motion patch stops refreshing the first crowd row                    | src/engine/lanes/crowd/rows.ts:278 (newRow)      |     1 |     1 | medium   |
| D4  | A regrouped voice that leaves lanes retains its retired crowd                                    | src/engine/lanes/crowd/rows.ts:70 (regroup)      |     – |     0 | medium   |
| D5  | Regroup can inherit idle status from a different set of channels                                 | src/engine/lanes/crowd/rows.ts:106 (join)        |     – |     0 | medium   |
| D6  | Wide motion fills ignore a voice's explicit `within` bound                                       | src/engine/lanes/crowd/sample.ts:86 (runMotion)  |     – |     0 | medium   |
| D7  | A silent wide tween can reuse a sample it never contributed                                      | src/engine/lanes/crowd/sample.ts:148 (runMotion) |     – |     0 | medium   |
| D8  | A zero-weight lane probe can cache a motion sample it never read.                                | src/engine/lanes/crowd/sample.ts:343 (settle)    |     – |     0 | medium   |
| D9  | A motion lane drops an arc subject's frozen first frame while a stagger is running               | src/engine/lanes/crowd/sample.ts:75 (runMotion)  |     1 |     3 | medium   |
| D10 | A refilled lane starts a motion for a subject that the caller never reads at positive weight     | src/engine/lanes/crowd/sample.ts:267 (move)      |     2 |     1 | medium   |
| D11 | Cueing a shared motion in a second mix leaves the first mix's crowd sampling an obsolete stretch | src/engine/lanes/crowd/rows.ts:302 (watchCrowd)  |     3 |     1 | medium   |
| D12 | A retained crowd motion patch keeps a discarded mix alive                                        | src/engine/lanes/crowd/rows.ts:302 (watchCrowd)  |     3 |     1 | medium   |
| D13 | Retrying retirement can decrement a subject's idle reach twice                                   | src/engine/lanes/crowd/rows.ts:347 (leaveCrowd)  |     4 |     2 | medium   |
| D14 | A same-time refill can replace an already-probed tween sample                                    | src/engine/lanes/crowd/sample.ts:350 (settle)    |     4 |     3 | medium   |
| D15 | Filling a wide motion lane advances the signal clock for subjects nobody probed                  | src/engine/lanes/crowd/sample.ts:99 (runMotion)  |     5 |     1 | medium   |
| D16 | A wide tween can throw while probing an unrelated subject                                        | src/engine/lanes/crowd/sample.ts:179 (runMotion) |     5 |     1 | medium   |
| D17 | A motion weight signal runs twice when the fill defers its sample                                | src/engine/lanes/crowd/sample.ts:284 (move)      |     6 |     1 | medium   |
| D18 | A pull exposes a later voice's committed retarget to an earlier callback                         | src/engine/lanes/crowd/sample.ts:285 (move)      |     7 |     2 | medium   |
