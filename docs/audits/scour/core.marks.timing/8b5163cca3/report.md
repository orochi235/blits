# core.marks.timing: saturation

Repeated blind reviews of the area `core.marks.timing` (2 files, 909 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.09. `skulkr scour report core.marks.timing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.22 |    $0.04 |     1.7 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.18 |    $0.06 |     1.4 |
|   3 | codex  |        6 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.24 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        8 |       10.0 |    2.0 |    21.3% |       – |
| all sources | Chao2     |         3 |        8 |        3.0 |    2.0 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------------|---------------------------------------------|------:|------:|----------|
| D1  | Timing can date a child's clock write to an earlier lap of its owner               | src/engine/marks/course.ts:178 (courseOf)   |     1 |     3 | medium   |
| D2  | Replacing a child clock can erase the replaced clock's historical intervals        | src/engine/marks/course.ts:165 (courseOf)   |     1 |     3 | medium   |
| D3  | A stepped owner remap uses its current direction to date both sides of a turn      | src/engine/marks/course.ts:108 (reachChild) |     1 |     3 | medium   |
| D4  | Timing truncates a fade that runs past the last pass                               | src/engine/marks/timing.ts:180 (work)       |     1 |     1 | medium   |
| D5  | Timing treats a voice frozen at opening as permanently spent                       | src/engine/marks/timing.ts:320 (spentAt)    |     1 |     1 | medium   |
| D6  | Timing substitutes a later owner ramp for the rate a finished child left at        | src/engine/marks/course.ts:402 (paceAt)     |     2 |     2 | medium   |
| D7  | A loop override keeps the old starting elapsed for a pending voice turned backward | src/engine/marks/timing.ts:296 (clockFor)   |     2 |     1 | medium   |
| D8  | Timing omits a sibling-relative fade while its owner is ramping toward reverse.    | src/engine/marks/timing.ts:431 (outOf)      |     3 |     1 | medium   |
