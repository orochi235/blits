# core.lanes.pull.columns: saturation

Repeated blind reviews of the area `core.lanes.pull.columns` (3 files, 872 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.25. `skulkr scour report core.lanes.pull.columns` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.22 |    $0.11 |     1.4 |
|   2 | codex  |        1 |   0 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.23 |    $0.23 |     1.3 |
|   3 | codex  |        1 |   0 |        2 |   1 |   0 |        2.0 |    0.0 |     0.0% | $0.30 |    $0.37 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |        5 |        6.3 |    1.3 |    34.2% |       – |
| all sources | Chao2     |         8 |        5 |        3.0 |    1.3 |    34.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                            | where                                                                                                                                    | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A queued contiguous run can read a slot reassigned later in the same pull                         | src/engine/lanes/pull/columns.ts:267 (copies)                                                                                            |     – |     0 | medium   |
| D2  | Pull silently ignores output columns supplied by prototype getters.                               | src/engine/lanes/pull/layout.ts:40 (columnsOf)                                                                                           |     – |     0 | low      |
| D3  | Overlapping output views produce different values on the lane and general paths                   | src/engine/lanes/pull/columns.ts:205 (flush)                                                                                             |     – |     0 | low      |
| D4  | A non-enumerable output column defined on the destination object itself is skipped by pull        | src/engine/lanes/pull/layout.ts:40 (columnsOf)                                                                                           |     – |     0 | low      |
| D5  | Roles lerp an angle axis in a mixed-operation vector instead of taking its mean direction         | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | medium   |
| D6  | Lane copyout returns a one-axis replacement vector as a number.                                   | src/engine/lanes/pull/gather.ts:398 (foldInto), src/engine/lanes/pull/copyout.ts:49 (copier), src/engine/lanes/pull/copyout.ts:69 (loop) |     – |     0 | medium   |
| D7  | Replacement color lanes pad short winning arrays with NaN.                                        | src/engine/lanes/pull/gather.ts:407 (foldInto), src/engine/lanes/pull/copyout.ts:18 (filled)                                             |     – |     0 | low      |
| D8  | A repeated angle write increases the role weight without contributing its vote to the angle mean. | src/engine/lanes/pull/gather.ts:148 (gatherInto)                                                                                         |     – |     0 | low      |
| D9  | A role collapses a larger color stack into one layer before folding it                            | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | low      |
| D10 | A bounded role leader loses its position in the lane fold.                                        | src/engine/lanes/pull/gather.ts:67 (gatherRole)                                                                                          |     – |     0 | medium   |
| D11 | A role fills a member's omitted heading axis with the value of the vector's first axis            | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | medium   |
| D12 | Lanes truncate an ink pose when it is used as a replacement color                                 | src/engine/lanes/pull/gather.ts:435 (foldInto)                                                                                           |     – |     0 | medium   |
| D13 | An empty column can disable pull history by appearing to overlap another column.                  | src/engine/lanes/pull/layout.ts:81 (overlaps)                                                                                            |     1 |     1 | low      |
| D14 | Lane roles ignore custom interpolators on stock numeric channels.                                 | src/engine/lanes/pull/gather.ts:126 (gatherScalar), src/engine/lanes/pull/gather.ts:171 (gatherInto)                                     |     1 |     3 | medium   |
