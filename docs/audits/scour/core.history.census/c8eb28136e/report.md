# core.history.census: saturation

Repeated blind reviews of the area `core.history.census` (1 file, 467 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.23. `skulkr ledger report core.history.census` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.15 |    $0.03 |     0.9 |
|   2 | codex  |        3 |   0 |        5 |   1 |   4 |        5.1 |    0.1 |     1.2% | $0.21 |    $0.07 |     1.1 |
|   3 | codex  |        4 |   1 |        5 |   1 |   1 |        5.0 |    0.0 |     4.2% | $0.16 |    $0.11 |     0.7 |
|   4 | codex  |        4 |   0 |        5 |   0 |   1 |        5.0 |    0.0 |     0.0% | $0.19 |    $0.14 |     0.9 |
|   5 | codex  |        4 |   1 |        6 |   1 |   1 |        6.0 |    0.0 |     3.3% | $0.19 |    $0.15 |     1.0 |
|   6 | codex  |        4 |   2 |        8 |   3 |   1 |        9.3 |    1.3 |    11.5% | $0.19 |    $0.14 |     0.9 |
|   7 | codex  |        4 |   2 |       10 |   3 |   3 |       11.3 |    1.3 |     8.3% | $0.19 |    $0.13 |     1.0 |
|   8 | codex  |        2 |   1 |       11 |   4 |   2 |       14.5 |    3.5 |    12.1% | $0.19 |    $0.13 |     0.8 |
|   9 | codex  |        3 |   1 |       12 |   5 |   1 |       16.4 |    4.4 |    14.9% | $0.23 |    $0.14 |     1.1 |
|  10 | codex  |        5 |   1 |       13 |   4 |   3 |       15.4 |    2.4 |     9.3% | $0.26 |    $0.15 |     1.4 |
|  11 | codex  |        2 |   2 |       15 |   6 |   3 |       20.5 |    5.5 |    14.0% | $0.29 |    $0.15 |     1.7 |
|  12 | codex  |        3 |   0 |       15 |   4 |   5 |       16.5 |    1.5 |     7.8% | $0.28 |    $0.17 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |        3 |        3.1 |    0.1 |     4.0% |       – |
| all sources | Chao2     |        12 |       15 |       12.0 |    1.5 |     7.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | The census treats discovery of kept state as independent of history                              | src/engine/history/census.ts:91 (voiceFields)      |     1 |     5 | medium   |
| D2  | The census marks the last lane decision safe to clear after rewind even though describe reads it | src/engine/history/census.ts:72 (voiceFields)      |     1 |     5 | medium   |
| D3  | The census gives lastPoses one copy rule for two different projection paths                      | src/engine/history/census.ts:243 (mixFields)       |     1 |     4 | low      |
| D4  | The census says projections own the placement index they actually share                          | src/engine/history/census.ts:311 (mixFields)       |     1 |     5 | low      |
| D5  | The census requires reducedNow to survive a seek that resamples it                               | src/engine/history/census.ts:273 (mixFields)       |     1 |     2 | low      |
| D6  | The census treats the paused replay cursor as disposable between calls                           | src/engine/history/census.ts:464 (transportFields) |     3 |     2 | medium   |
| D7  | Clearing the mix waking flag after a seek can suppress the wake the seek scheduled               | src/engine/history/census.ts:288 (mixFields)       |     5 |     1 | medium   |
| D8  | The census says ahead projections share the live grid sample cache                               | src/engine/history/census.ts:387 (mixFields)       |     6 |     4 | low      |
| D9  | The census says a read ahead starts without pending owner jumps                                  | src/engine/history/census.ts:262 (mixFields)       |     6 |     5 | low      |
| D10 | The census expects projection to reset the caller's retargets option                             | src/engine/history/census.ts:257 (mixFields)       |     7 |     1 | low      |
| D11 | The census classifies configured role tags as blank in projections                               | src/engine/history/census.ts:338 (mixFields)       |     7 |     1 | low      |
| D12 | The places census calls a history-free read back a historical view                               | src/engine/history/census.ts:315 (mixFields)       |     8 |     2 | medium   |
| D13 | The census says historical readbacks inherit a wake pending on the live mix                      | src/engine/history/census.ts:292 (mixFields)       |     9 |     2 | low      |
| D14 | The census marks an off-lane decision stale even though movement reads it                        | src/engine/history/census.ts:71 (voiceFields)      |    10 |     1 | low      |
| D15 | The census treats pending projection settlements as disposable between calls                     | src/engine/history/census.ts:487 (transportFields) |    11 |     2 | medium   |
| D16 | The census says projections discard the stopped clock's announcement filters                     | src/engine/history/census.ts:448 (transportFields) |    11 |     2 | low      |
