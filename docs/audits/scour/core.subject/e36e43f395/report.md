# core.subject: saturation

Repeated blind reviews of the area `core.subject` (4 files, 586 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.97). The next defect should cost about $0.28. `skulkr scour report core.subject` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.21 |    $0.05 |     1.6 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.22 |    $0.11 |     1.6 |
|   3 | codex  |        6 |   3 |        7 |   3 |   2 |        8.5 |    1.5 |    13.8% | $0.24 |    $0.10 |     1.9 |
|   4 | codex  |        1 |   1 |        8 |   4 |   2 |       11.0 |    3.0 |    21.4% | $0.47 |    $0.14 |     2.5 |
|   5 | codex  |        2 |   1 |        9 |   4 |   3 |       11.1 |    2.1 |    18.2% | $0.54 |    $0.19 |     2.5 |
|   6 | codex  |        1 |   0 |        9 |   4 |   2 |       12.3 |    3.3 |    19.6% | $0.45 |    $0.24 |     2.0 |
|   7 | codex  |        1 |   1 |       10 |   5 |   2 |       15.4 |    5.4 |    24.5% | $0.25 |    $0.24 |     1.2 |
|   8 | codex  |        1 |   0 |       10 |   4 |   3 |       12.3 |    2.3 |    17.3% | $0.34 |    $0.27 |     1.7 |
|   9 | codex  |        2 |   1 |       11 |   5 |   2 |       16.6 |    5.6 |    21.6% | $0.24 |    $0.27 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         9 |       11 |        9.0 |    5.6 |    21.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                              | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Replacing one subject can retire a voice that also names undefined                                 | src/engine/subject/named.ts:36 (Named constructor) |     1 |     3 | low      |
| D2  | Sharing a long subject list can change the sign of zero seen by stagger                            | src/engine/subject/named.ts:122 (Recent.find)      |     1 |     2 | low      |
| D3  | A collected first object keeps its number and owner record indefinitely in a mixed-key registry    | src/engine/subject/numbers.ts:55 (Numbers.take)    |     1 |     2 | low      |
| D4  | Renumbering can overwrite a lane value still queued for a prior pull row                           | src/engine/subject/renumber.ts:55 (renumber)       |     1 |     3 | medium   |
| D5  | Cueing an array with a custom iterator ignores the subjects it yields.                             | src/engine/subject/named.ts:28 (Named.constructor) |     3 |     1 | low      |
| D6  | An array's slice implementation can corrupt a voice's subject list.                                | src/engine/subject/named.ts:36 (Named.constructor) |     3 |     1 | low      |
| D7  | A long array with computed entries can give a voice different subjects for listing and membership. | src/engine/subject/named.ts:31 (Named.constructor) |     3 |     1 | low      |
| D8  | Collecting a motion's only subject leaves its queued retargets in the patch                        | src/engine/subject/numbers.ts:58 (Numbers.take)    |     4 |     3 | low      |
| D9  | A named voice can play past its last subject in either direction                                   | src/engine/subject/named.ts:59 (Named constructor) |     5 |     1 | medium   |
| D10 | Numbering a callable (function) subject holds it strongly, so it is never garbage collected        | src/engine/subject/numbers.ts:55 (Numbers.take)    |     7 |     3 | medium   |
| D11 | Renumbering a subject leaves its blend input revision at the old slot                              | src/engine/subject/renumber.ts:74 (reblend)        |     9 |     1 | low      |
