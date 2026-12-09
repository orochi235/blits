# core.lanes.qualify: saturation

Repeated blind reviews of the area `core.lanes.qualify` (2 files, 650 lines) at the frozen commit
`03fecd5641`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.32. `skulkr scour report core.lanes.qualify` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.24 |    $0.05 |     1.5 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.37 |    $0.09 |     2.8 |
|   3 | codex  |        4 |   1 |        8 |   5 |   0 |       14.7 |    6.7 |    28.6% | $0.37 |    $0.12 |     2.0 |
|   4 | codex  |        1 |   1 |        9 |   6 |   0 |       20.3 |   11.3 |    35.3% | $0.50 |    $0.16 |     2.4 |
|   5 | codex  |        3 |   0 |        9 |   4 |   2 |       12.2 |    3.2 |    17.8% | $0.41 |    $0.21 |     1.9 |
|   6 | codex  |        5 |   2 |       11 |   6 |   0 |       23.5 |   12.5 |    24.2% | $0.49 |    $0.22 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       11 |        6.0 |   12.5 |    24.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                                               | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Retiring laned voices retain their weight balls indefinitely                                        | src/engine/lanes/qualify.ts:343 (retouch), src/engine/lanes/qualify.ts:496 (relane) |     1 |     3 | medium   |
| D2  | Off-lane read tracking stops reclaiming dropped subjects when a wide voice is present               | src/engine/lanes/off.ts:63 (markBounds)                                             |     1 |     5 | medium   |
| D3  | A throwing finder leaves a partial reach mask marked current                                        | src/engine/lanes/off.ts:54 (markBounds)                                             |     1 |     3 | medium   |
| D4  | A same-frame position update can hide a newly in-bound voice from pull                              | src/engine/lanes/off.ts:54 (markBounds)                                             |     1 |     1 | medium   |
| D5  | Incremental voice changes can disagree with full qualification about array patch calls              | src/engine/lanes/qualify.ts:369 (retouch), src/engine/lanes/qualify.ts:496 (relane) |     1 |     3 | medium   |
| D6  | Roles on mixed numeric vectors interpolate angle axes in cue order.                                 | src/engine/lanes/qualify.ts:208 (requalify)                                         |     2 |     1 | medium   |
| D7  | Retiring a lane voice can leave a function patch qualified by the departed voice.                   | src/engine/lanes/qualify.ts:353 (retouch)                                           |     2 |     1 | low      |
| D8  | Retiring a lane can leave a surviving function voice on a lane that full qualification would close. | src/engine/lanes/qualify.ts:500 (relane)                                            |     3 |     1 | low      |
| D9  | Bounded voices can stay alive indefinitely after a fade at rest                                     | src/engine/lanes/off.ts:32 (markReach)                                              |     4 |     3 | medium   |
| D10 | A nested probe that grows the subject table discards bound marks already set                        | src/engine/lanes/off.ts:61 (rebuildBounds)                                          |     6 |     1 | low      |
| D11 | A bound added after qualification leaves a stale weight behind when its voice leaves lanes          | src/engine/lanes/qualify.ts:552 (leave)                                             |     6 |     1 | medium   |
