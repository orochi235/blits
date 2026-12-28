# core.lanes.qualify: saturation

Repeated blind reviews of the area `core.lanes.qualify` (3 files, 650 lines) at the frozen commit
`03fecd5641`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D12 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.39. `skulkr ledger report core.lanes.qualify` rewrites this file from the ledger.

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
|   5 | codex  |        3 |   0 |        9 |   5 |   1 |       13.0 |    4.0 |    28.4% | $0.41 |    $0.21 |     1.9 |
|   6 | codex  |        5 |   2 |       11 |   7 |   0 |       28.5 |   17.5 |    34.5% | $0.49 |    $0.22 |     2.6 |
|   7 | codex  |        4 |   4 |       15 |  11 |   0 |       62.1 |   47.1 |    46.3% | $0.48 |    $0.19 |     2.9 |
|   8 | codex  |        4 |   2 |       17 |  11 |   2 |       43.5 |   26.5 |    38.7% | $0.51 |    $0.20 |     3.5 |
|   9 | codex  |        3 |   2 |       19 |  13 |   1 |       53.7 |   34.7 |    42.5% | $0.48 |    $0.20 |     2.8 |
|  10 | codex  |        3 |   0 |       19 |  11 |   3 |       37.2 |   18.2 |    31.4% | $0.53 |    $0.23 |     3.3 |
|  11 | codex  |        3 |   1 |       20 |  11 |   4 |       33.8 |   13.8 |    28.5% | $0.40 |    $0.24 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       10.6 |    1.6 |    15.7% |       – |
| all sources | Chao2     |        11 |       20 |       11.0 |   13.8 |    28.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                                                | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Retiring laned voices retain their weight balls indefinitely                                        | src/engine/lanes/qualify.ts:343 (retouch), src/engine/lanes/qualify.ts:496 (relane)  |     1 |     3 | medium   |
| D2  | Off-lane read tracking stops reclaiming dropped subjects when a wide voice is present               | src/engine/lanes/off.ts:63 (markBounds)                                              |     1 |     3 | medium   |
| D3  | A throwing finder leaves a partial reach mask marked current                                        | src/engine/lanes/off.ts:54 (markBounds)                                              |     1 |     3 | medium   |
| D4  | A same-frame position update can hide a newly in-bound voice from pull                              | src/engine/lanes/off.ts:54 (markBounds)                                              |     1 |     1 | medium   |
| D5  | Incremental voice changes can disagree with full qualification about array patch calls              | src/engine/lanes/qualify.ts:369 (retouch), src/engine/lanes/qualify.ts:496 (relane)  |     1 |     1 | medium   |
| D6  | Roles on mixed numeric vectors interpolate angle axes in cue order.                                 | src/engine/lanes/qualify.ts:208 (requalify)                                          |     2 |     1 | medium   |
| D7  | Retiring a lane voice can leave a function patch qualified by the departed voice.                   | src/engine/lanes/qualify.ts:353 (retouch)                                            |     2 |     1 | low      |
| D8  | Retiring a lane can leave a surviving function voice on a lane that full qualification would close. | src/engine/lanes/qualify.ts:500 (relane)                                             |     3 |     1 | low      |
| D9  | Bounded voices can stay alive indefinitely after a fade at rest                                     | src/engine/lanes/off.ts:32 (markReach)                                               |     4 |     3 | medium   |
| D10 | A nested probe that grows the subject table discards bound marks already set                        | src/engine/lanes/off.ts:61 (rebuildBounds)                                           |     6 |     1 | low      |
| D11 | A bound added after qualification leaves a stale weight behind when its voice leaves lanes          | src/engine/lanes/qualify.ts:552 (leave)                                              |     6 |     1 | medium   |
| D12 | A throwing motion easing can leave qualification marked current halfway through a rebuild           | src/engine/lanes/qualify.ts:84 (requalify)                                           |     7 |     5 | medium   |
| D13 | A wide off-lane voice prevents pruning records for collected subjects                               | src/engine/lanes/off.ts:117 (rebuildBounds)                                          |     7 |     2 | medium   |
| D14 | A bounded voice can disappear on a second probe of a newly numbered subject                         | src/engine/lanes/off.ts:56 (markSubject)                                             |     7 |     2 | medium   |
| D15 | A future cue can invoke its finder before it starts                                                 | src/engine/lanes/off.ts:118 (rebuildBounds)                                          |     7 |     2 | medium   |
| D16 | A joining array callback can bypass the qualification rule for crowds                               | src/engine/lanes/qualify.ts:422 (retouch)                                            |     8 |     1 | medium   |
| D17 | A failed incremental crowd removal retains the retired tween's row and watcher                      | src/engine/lanes/qualify.ts:373 (retouch), src/engine/lanes/qualify.ts:389 (retouch) |     8 |     2 | medium   |
| D18 | Compacted retirements can leave reach marks for expired event voices                                | src/engine/lanes/qualify.ts:426 (retouch)                                            |     9 |     1 | medium   |
| D19 | Tracking a bounded off-lane read can keep an abandoned object subject alive                         | src/engine/lanes/off.ts:136 (rebuildBounds)                                          |     9 |     1 | medium   |
| D20 | Incremental qualification reports the wrong reason for a shared channel                             | src/engine/lanes/qualify.ts:415 (retouch)                                            |    11 |     1 | low      |
