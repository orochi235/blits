# core.lanes.pull.pull: saturation

Repeated blind reviews of the area `core.lanes.pull.pull` (3 files, 912 lines) at the frozen commit
`ae10090855`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.3%). The next defect should cost about $0.18. `skulkr scour report core.lanes.pull.pull` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.36 |    $0.03 |     2.6 |
|   2 | codex  |       12 |   3 |       14 |   5 |   9 |       14.7 |    0.7 |     4.7% | $0.34 |    $0.05 |     2.4 |
|   3 | codex  |       15 |   4 |       18 |   7 |   2 |       26.2 |    8.2 |    14.3% | $0.36 |    $0.06 |     3.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       26.2 |    8.2 |    14.3% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |    8.2 |    14.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Repeated pulls at a paused mix time grow the trail without bound                                            | src/engine/lanes/pull/trail.ts:45 (Trail.record)    |     1 |     3 | medium   |
| D2  | Expired trail entries keep old subjects alive                                                               | src/engine/lanes/pull/trail.ts:42 (Trail.record)    |     1 |     3 | medium   |
| D3  | A later pull that clears a channel leaves its earlier value in the trail                                    | src/engine/lanes/pull/trail.ts:106 (poseIn)         |     1 |     3 | medium   |
| D4  | Probe rows retain copied nonnumeric values after drop or seek                                               | src/engine/lanes/pull/trail.ts:199 (Probes.release) |     1 |     3 | medium   |
| D5  | Dropped subjects can retarget from their old pull history                                                   | src/engine/lanes/pull/trail.ts:72 (Trail.frames)    |     1 |     3 | medium   |
| D6  | A channel named constructor is skipped when reconstructing a pulled pose                                    | src/engine/lanes/pull/trail.ts:102 (poseIn)         |     1 |     3 | low      |
| D7  | Pull cannot write a custom rest-less channel containing a numeric tuple                                     | src/engine/lanes/pull/pull.ts:296 (columnsOf)       |     1 |     3 | medium   |
| D8  | Pulling inside a subject iterator redirects the outer pull's output                                         | src/engine/lanes/pull/pull.ts:288 (columnsOf)       |     1 |     3 | medium   |
| D9  | A numeric-first mixed tuple changes shape or disappears from recorded probes                                | src/engine/lanes/pull/trail.ts:264 (noterFor)       |     1 |     1 | low      |
| D10 | Pull history turns a one-axis vector into a scalar                                                          | src/engine/lanes/pull/trail.ts:105 (poseIn)         |     1 |     3 | medium   |
| D11 | A queued contiguous run can read a slot reassigned later in the same pull                                   | src/engine/lanes/pull/columns.ts:267 (copies)       |     1 |     2 | medium   |
| D12 | Pull can use pre-sync state for subjects yielded after a sync.                                              | src/engine/lanes/pull/pull.ts:93 (pull)             |     2 |     2 | low      |
| D13 | Pull can reuse an invalidated chain for a later row.                                                        | src/engine/lanes/pull/pull.ts:226 (readAll)         |     2 |     1 | medium   |
| D14 | A mix retains output buffers for columns the caller no longer pulls.                                        | src/engine/lanes/pull/pull.ts:302 (columnsOf)       |     2 |     1 | medium   |
| D15 | Probe sample rows are never reclaimed when their subjects are garbage-collected.                            | src/engine/lanes/pull/trail.ts:177 (Probes.rowOf)   |     3 |     1 | medium   |
| D16 | Pulling other subjects erases the previous sample needed to calculate a sparsely pulled subject's velocity. | src/engine/lanes/pull/trail.ts:38 (Trail.record)    |     3 |     1 | medium   |
| D17 | A pre-sync probe can mask all later timed samples during retargeting.                                       | src/engine/lanes/pull/pull.ts:73 (keep)             |     3 |     1 | medium   |
| D18 | Pull ignores a custom iterator on an array.                                                                 | src/engine/lanes/pull/pull.ts:106 (pull)            |     3 |     1 | low      |
