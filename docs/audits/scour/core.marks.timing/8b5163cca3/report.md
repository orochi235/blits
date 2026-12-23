# core.marks.timing: saturation

Repeated blind reviews of the area `core.marks.timing` (2 files, 909 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D9 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.21. `skulkr scour report core.marks.timing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.22 |    $0.04 |     1.7 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.18 |    $0.06 |     1.4 |
|   3 | codex  |        6 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.24 |    $0.08 |     1.8 |
|   4 | codex  |        5 |   5 |       13 |   9 |   1 |       26.5 |   13.5 |    41.9% | $0.24 |    $0.07 |     1.5 |
|   5 | codex  |        9 |   6 |       19 |  12 |   4 |       33.4 |   14.4 |    35.5% | $0.42 |    $0.07 |     3.0 |
|   6 | codex  |        4 |   1 |       20 |  11 |   5 |       30.1 |   10.1 |    28.2% | $0.26 |    $0.08 |     1.7 |
|   7 | codex  |        6 |   3 |       23 |  13 |   5 |       37.5 |   14.5 |    29.5% | $0.34 |    $0.08 |     2.4 |
|   8 | codex  |        5 |   0 |       23 |  11 |   6 |       31.8 |    8.8 |    21.6% | $0.34 |    $0.10 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       15 |       18.9 |    3.9 |    17.8% |       – |
| all sources | Chao2     |         8 |       23 |        8.0 |    8.8 |    21.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                        | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|----------------------------------------------|------:|------:|----------|
| D1  | Timing can date a child's clock write to an earlier lap of its owner                                               | src/engine/marks/course.ts:178 (courseOf)    |     1 |     3 | medium   |
| D2  | Replacing a child clock can erase the replaced clock's historical intervals                                        | src/engine/marks/course.ts:165 (courseOf)    |     1 |     3 | medium   |
| D3  | A stepped owner remap uses its current direction to date both sides of a turn                                      | src/engine/marks/course.ts:108 (reachChild)  |     1 |     3 | medium   |
| D4  | Timing truncates a fade that runs past the last pass                                                               | src/engine/marks/timing.ts:180 (work)        |     1 |     1 | medium   |
| D5  | Timing treats a voice frozen at opening as permanently spent                                                       | src/engine/marks/timing.ts:320 (spentAt)     |     1 |     1 | medium   |
| D6  | Timing substitutes a later owner ramp for the rate a finished child left at                                        | src/engine/marks/course.ts:402 (paceAt)      |     2 |     2 | medium   |
| D7  | A loop override keeps the old starting elapsed for a pending voice turned backward                                 | src/engine/marks/timing.ts:296 (clockFor)    |     2 |     1 | medium   |
| D8  | Timing omits a sibling-relative fade while its owner is ramping toward reverse.                                    | src/engine/marks/timing.ts:431 (outOf)       |     3 |     1 | medium   |
| D9  | A reversing remap closes a nested owner's window at the first edge of a plateau                                    | src/engine/marks/course.ts:241 (pastStart)   |     4 |     5 | medium   |
| D10 | Stated pass windows lose the return leg after a natural exit                                                       | src/engine/marks/timing.ts:177 (work, visit) |     4 |     1 | medium   |
| D11 | Owned clock edits revert too early when the owner reverses across a plateau                                        | src/engine/marks/course.ts:178 (courseOf)    |     4 |     2 | medium   |
| D12 | Timing with a loop override can erase an explicit fade                                                             | src/engine/marks/timing.ts:491 (cutAt)       |     4 |     4 | medium   |
| D13 | Timing retains unbounded stagger reservations for subjects that never play                                         | src/engine/marks/timing.ts:268 (delaysOf)    |     4 |     1 | medium   |
| D14 | A fade scheduled after frozen passes extends the reported pass visibility                                          | src/engine/marks/timing.ts:149 (work)        |     5 |     3 | medium   |
| D15 | A pending child can start on a descending remap plateau that timing says it will never show on                     | src/engine/marks/course.ts:333 (firstStart)  |     5 |     2 | medium   |
| D16 | Timing uses a stale end anchor for a voice on the mix clock after its target is retimed                            | src/engine/marks/timing.ts:442 (outOf)       |     5 |     1 | medium   |
| D17 | Timing uses a stale start anchor after its target is retimed                                                       | src/engine/marks/timing.ts:80 (work)         |     5 |     1 | medium   |
| D18 | A weight write changes the loop estimate of a backward voice without changing its clock                            | src/engine/marks/timing.ts:313 (clockFor)    |     5 |     2 | medium   |
| D19 | A completed voice reports its host pace using later mix rate changes                                               | src/engine/marks/course.ts:350 (paceAt)      |     5 |     2 | medium   |
| D20 | Timing keeps a child's written clock after its owner backs off a plateau, when the write should have been reverted | src/engine/marks/course.ts:178 (courseOf)    |     6 |     2 | medium   |
| D21 | A loop override inherits the original pass limit at a turn before the owner opens                                  | src/engine/marks/timing.ts:143 (work)        |     7 |     1 | medium   |
| D22 | Timing projects a subject past its explicitly scheduled fade                                                       | src/engine/marks/timing.ts:217 (work)        |     7 |     1 | medium   |
| D23 | Timing misses a child that starts at the exact peak of an owner's reversing ramp                                   | src/engine/marks/course.ts:333 (firstStart)  |     7 |     1 | low      |
