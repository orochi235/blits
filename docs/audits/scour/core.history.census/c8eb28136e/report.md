# core.history.census: saturation

Repeated blind reviews of the area `core.history.census` (1 file, 467 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D2 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr scour report core.history.census` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.15 |    $0.03 |     0.9 |
|   2 | codex  |        3 |   0 |        5 |   1 |   4 |        5.1 |    0.1 |     1.2% | $0.21 |    $0.07 |     1.1 |
|   3 | codex  |        4 |   1 |        6 |   2 |   1 |        6.3 |    0.3 |    10.3% | $0.16 |    $0.09 |     0.7 |
|   4 | codex  |        4 |   0 |        6 |   1 |   1 |        6.0 |    0.0 |     3.5% | $0.19 |    $0.12 |     0.9 |
|   5 | codex  |        4 |   1 |        7 |   2 |   1 |        7.4 |    0.4 |     7.6% | $0.19 |    $0.13 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        7 |        7.4 |    0.4 |     7.6% |       – |
| all sources | Chao2     |         5 |        7 |        5.0 |    0.4 |     7.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | The census treats discovery of kept state as independent of history                              | src/engine/history/census.ts:91 (voiceFields)      |     1 |     3 | medium   |
| D2  | The census marks the last lane decision safe to clear after rewind even though describe reads it | src/engine/history/census.ts:72 (voiceFields)      |     1 |     5 | medium   |
| D3  | The census gives lastPoses one copy rule for two different projection paths                      | src/engine/history/census.ts:243 (mixFields)       |     1 |     4 | low      |
| D4  | The census says projections own the placement index they actually share                          | src/engine/history/census.ts:311 (mixFields)       |     1 |     5 | low      |
| D5  | The census requires reducedNow to survive a seek that resamples it                               | src/engine/history/census.ts:273 (mixFields)       |     1 |     2 | low      |
| D6  | The census treats the paused replay cursor as disposable between calls                           | src/engine/history/census.ts:464 (transportFields) |     3 |     1 | medium   |
| D7  | Clearing the mix waking flag after a seek can suppress the wake the seek scheduled               | src/engine/history/census.ts:288 (mixFields)       |     5 |     1 | medium   |
