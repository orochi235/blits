# core.lanes.subjects: saturation

Repeated blind reviews of the area `core.lanes.subjects` (4 files, 194 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next defect would cost about $0.55, over the limit of $0.34 (4× the $0.08 going rate). The next defect should cost about $0.55. `skulkr scour report core.lanes.subjects` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.23 |    $0.11 |     1.2 |
|   2 | codex  |        1 |   0 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.20 |    $0.21 |     1.3 |
|   3 | codex  |        1 |   0 |        2 |   1 |   0 |        2.0 |    0.0 |     0.0% | $0.16 |    $0.29 |     0.9 |
|   4 | codex  |        2 |   2 |        4 |   3 |   0 |        6.3 |    2.3 |    37.5% | $0.42 |    $0.25 |     2.6 |
|   5 | codex  |        2 |   2 |        6 |   5 |   0 |       14.0 |    8.0 |    55.6% | $0.39 |    $0.23 |     1.7 |
|   6 | codex  |        2 |   0 |        6 |   3 |   2 |        7.9 |    1.9 |    23.7% | $0.38 |    $0.30 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        4 |        4.7 |    0.7 |    16.7% |       – |
| all sources | Chao2     |         6 |        6 |        6.0 |    1.9 |    23.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                              | where                                                                                                       | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Dropping a subject leaves its lane debt attached to a reusable number                                               | src/engine/lanes/subjects/lanesubjects.ts:58 (forget)                                                       |     1 |     1 | low      |
| D2  | Lane debts stop being recognized after 2³¹ fills                                                                    | src/engine/lanes/subjects/owed.ts:44 (owe)                                                                  |     1 |     3 | low      |
| D3  | Growing the subject table during a first-meeting callback loses the outer probe's stamps                            | src/engine/lanes/subjects/lanesubjects.ts:83 (grow)                                                         |     4 |     1 | medium   |
| D4  | A failed first relink after seeking makes a retry reuse future role state                                           | src/engine/lanes/subjects/lanesubjects.ts:47 (renew)                                                        |     4 |     2 | medium   |
| D5  | Forgetting the last subject that owes a lane debt leaves Owed.any reporting true, so pull renumbering stays blocked | src/engine/lanes/subjects/owed.ts:27 (Owed.forget), src/engine/lanes/subjects/owed.ts:32 (Owed.any)         |     5 |     2 | low      |
| D6  | A newly numbered subject can inherit a stale 'reached' mark left by an unrelated off-lane voice                     | src/engine/lanes/subjects/lanesubjects.ts:23 (number), src/engine/lanes/subjects/lanesubjects.ts:49 (renew) |     5 |     1 | low      |
