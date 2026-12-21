# core.lanes.lane: saturation

Repeated blind reviews of the area `core.lanes.lane` (1 file, 454 lines) at the frozen commit
`ae10090855`, with no fixes between them, from `codex`, `claude`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.32. `skulkr scour report core.lanes.lane` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.23 |    $0.12 |     1.7 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.22 |    $0.11 |     1.5 |
|   3 | codex  |        3 |   0 |        4 |   1 |   2 |        4.2 |    0.2 |     4.2% | $0.26 |    $0.18 |     1.6 |
|   4 | codex  |        1 |   1 |        5 |   2 |   2 |        5.8 |    0.8 |    13.3% | $0.53 |    $0.25 |     3.4 |
|   5 | codex  |        1 |   1 |        6 |   3 |   2 |        7.8 |    1.8 |    22.5% | $0.40 |    $0.27 |     1.9 |
|   6 | codex  |        1 |   1 |        7 |   4 |   2 |       10.3 |    3.3 |    30.3% | $0.44 |    $0.30 |     2.2 |
|   7 | claude |        1 |   1 |        8 |   5 |   2 |       13.4 |    5.4 |    36.8% | $2.48 |    $0.57 |     2.1 |
|   8 | codex  |        1 |   1 |        9 |   6 |   2 |       16.9 |    7.9 |    42.1% | $0.34 |    $0.54 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over           | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|----------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex          | Chao2     |         4 |        4 |        8.5 |    4.5 |    81.8% |       – |
| claude         | Chao2     |         1 |        1 |          – |      – |        – |       – |
| all sources    | Chao2     |         8 |        9 |        8.0 |    8.0 |    47.1% |       – |
| codex × claude | Chapman   |         – |        9 |       17.0 |    8.0 |        – |       0 |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                            | where                                                                            | first | codex | claude | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|------:|------:|-------:|----------|
| D1  | A fill callback can read an older weight for a subject whose row has yet to run                                                   | src/engine/lanes/lane.ts:95 (keepProbed)                                         |     1 |     3 |      0 | medium   |
| D2  | Synchronous subject removal invalidates the lane row a fill is processing                                                         | src/engine/lanes/lane.ts:430 (Lane.remove)                                       |     1 |     2 |      0 | medium   |
| D3  | A lane can mark an unfinished staggered fade as fully opaque.                                                                     | src/engine/lanes/lane.ts:293 (Lane.latestSince)                                  |     2 |     2 |      0 | medium   |
| D4  | Removing a collected subject can clear the live mapping for a recycled motion number.                                             | src/engine/lanes/lane.ts:435 (Lane.remove)                                       |     2 |     1 |      0 | low      |
| D5  | A tween mutation during a lane fill leaves the preceding fill's sample in place instead of resampling                             | src/engine/lanes/lane.ts:317 (Lane.bareFill, Lane.bareElapsed, Lane.bareSeeks)   |     4 |     1 |      0 | medium   |
| D6  | A subject that fades out during its first patch call can still receive a late lane contribution after removal                     | src/engine/lanes/lane.ts:445 (Lane.remove)                                       |     5 |     1 |      0 | medium   |
| D7  | Retargeting writes a saved tween sample into a lane row that has already been vacated                                             | src/engine/lanes/lane.ts:336 (Lane.fix)                                          |     6 |     1 |      0 | medium   |
| D8  | A lane keeps a motion patch's number for a subject after the patch has given that number up, so it plays another subject's motion | src/engine/lanes/lane.ts:342 (Lane.numbered, with the `Row.MSLOT` it pairs with) |     7 |     0 |      1 | medium   |
| D9  | A same-frame refill can replace an already probed tween sample                                                                    | src/engine/lanes/lane.ts:338 (Lane.fix)                                          |     8 |     1 |      0 | medium   |
