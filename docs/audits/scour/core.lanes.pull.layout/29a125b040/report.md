# core.lanes.pull.layout: saturation

Repeated blind reviews of the area `core.lanes.pull.layout` (4 files, 799 lines) at the frozen commit
`29a125b040`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.23. `skulkr scour report core.lanes.pull.layout` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.34 |    $0.05 |     2.5 |
|   2 | codex  |        8 |   2 |        9 |   3 |   6 |        9.4 |    0.4 |     4.0% | $0.25 |    $0.07 |     2.5 |
|   3 | codex  |        6 |   2 |       11 |   4 |   4 |       12.3 |    1.3 |     9.5% | $0.28 |    $0.08 |     2.2 |
|   4 | codex  |        8 |   5 |       16 |   9 |   3 |       26.1 |   10.1 |    25.4% | $0.46 |    $0.08 |     2.7 |
|   5 | codex  |        7 |   2 |       18 |   8 |   6 |       22.3 |    4.3 |    16.2% | $0.51 |    $0.10 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         8 |       31 |        5.0 |   10.6 |    15.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Repeated pulls at a paused mix time grow the trail without bound                                            | src/engine/lanes/pull/trail.ts:45 (Trail.record)    |     1 |     5 | medium   |
| D2  | Expired trail entries keep old subjects alive                                                               | src/engine/lanes/pull/trail.ts:42 (Trail.record)    |     – |     0 | medium   |
| D3  | A later pull that clears a channel leaves its earlier value in the trail                                    | src/engine/lanes/pull/trail.ts:106 (poseIn)         |     – |     0 | medium   |
| D4  | Probe rows retain copied nonnumeric values after drop or seek                                               | src/engine/lanes/pull/trail.ts:199 (Probes.release) |     – |     0 | medium   |
| D5  | Dropped subjects can retarget from their old pull history                                                   | src/engine/lanes/pull/trail.ts:72 (Trail.frames)    |     1 |     2 | medium   |
| D6  | A channel named constructor is skipped when reconstructing a pulled pose                                    | src/engine/lanes/pull/trail.ts:102 (poseIn)         |     – |     0 | low      |
| D7  | Pull cannot write a custom rest-less channel containing a numeric tuple                                     | src/engine/lanes/pull/pull.ts:296 (columnsOf)       |     1 |     5 | medium   |
| D8  | Pulling inside a subject iterator redirects the outer pull's output                                         | src/engine/lanes/pull/pull.ts:288 (columnsOf)       |     – |     0 | medium   |
| D9  | A numeric-first mixed tuple changes shape or disappears from recorded probes                                | src/engine/lanes/pull/trail.ts:264 (noterFor)       |     – |     0 | low      |
| D10 | Pull history turns a one-axis vector into a scalar                                                          | src/engine/lanes/pull/trail.ts:105 (poseIn)         |     4 |     1 | medium   |
| D11 | A queued contiguous run can read a slot reassigned later in the same pull                                   | src/engine/lanes/pull/columns.ts:267 (copies)       |     – |     0 | medium   |
| D12 | Pull can use pre-sync state for subjects yielded after a sync.                                              | src/engine/lanes/pull/pull.ts:93 (pull)             |     – |     0 | low      |
| D13 | Pull can reuse an invalidated chain for a later row.                                                        | src/engine/lanes/pull/pull.ts:226 (readAll)         |     – |     0 | medium   |
| D14 | A mix retains output buffers for columns the caller no longer pulls.                                        | src/engine/lanes/pull/pull.ts:302 (columnsOf)       |     – |     0 | medium   |
| D15 | Probe sample rows are never reclaimed when their subjects are garbage-collected.                            | src/engine/lanes/pull/trail.ts:177 (Probes.rowOf)   |     – |     0 | medium   |
| D16 | Pulling other subjects erases the previous sample needed to calculate a sparsely pulled subject's velocity. | src/engine/lanes/pull/trail.ts:38 (Trail.record)    |     1 |     3 | medium   |
| D17 | A pre-sync probe can mask all later timed samples during retargeting.                                       | src/engine/lanes/pull/pull.ts:73 (keep)             |     – |     0 | medium   |
| D18 | Pull ignores a custom iterator on an array.                                                                 | src/engine/lanes/pull/pull.ts:106 (pull)            |     – |     0 | low      |
| D19 | Callbacks can grow the input array after pull has checked output capacity.                                  | src/engine/lanes/pull/pull.ts:91 (pull)             |     1 |     2 | medium   |
| D20 | A nested pull overwrites the outer pull's partially folded pose.                                            | src/engine/lanes/pull/pull.ts:196 (readAll)         |     1 |     2 | medium   |
| D21 | The retarget trail uses the first occurrence of a repeated subject.                                         | src/engine/lanes/pull/trail.ts:133 (poseIn)         |     1 |     3 | low      |
| D22 | A reentrant pull can erase the chain remembered by the outer pull.                                          | src/engine/lanes/pull/pull.ts:225 (readAll)         |     2 |     1 | medium   |
| D23 | Pull silently ignores output columns supplied by prototype getters.                                         | src/engine/lanes/pull/layout.ts:40 (columnsOf)      |     2 |     1 | low      |
| D24 | Overlapping output views produce different values on the lane and general paths                             | src/engine/lanes/pull/columns.ts:205 (flush)        |     3 |     1 | low      |
| D25 | Pull restores a dropped subject's retarget history after a later row drops it                               | src/engine/lanes/pull/pull.ts:149 (pull)            |     3 |     1 | medium   |
| D26 | Overlapping output columns corrupt the poses recorded in the trail for retargeting                          | src/engine/lanes/pull/trail.ts:92 (Trail.record)    |     4 |     2 | medium   |
| D27 | A non-enumerable output column defined on the destination object itself is skipped by pull                  | src/engine/lanes/pull/layout.ts:40 (columnsOf)      |     4 |     2 | low      |
| D28 | At-rest status can disagree with the pose the same pull just returned                                       | src/engine/lanes/pull/pull.ts:310 (readAll)         |     4 |     2 | medium   |
| D29 | At the same mix time, an older probe sample wins over a newer pull for retargeting                          | src/engine/lanes/pull/pull.ts:175 (pullBatch)       |     4 |     1 | medium   |
| D30 | Dropping a subject mid-pull also erases a read of that subject recorded later in the same pull              | src/engine/lanes/pull/trail.ts:77 (Trail.record)    |     5 |     1 | medium   |
| D31 | Pull commits a motion for a row that a patch replaces before the row is read                                | src/engine/lanes/pull/pull.ts:208 (markRead)        |     5 |     1 | low      |
