# core.lanes.pull.pull: saturation

Repeated blind reviews of the area `core.lanes.pull.pull` (3 files, 917 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.32. `skulkr scour report core.lanes.pull.pull` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   1 |        3 |   3 |   0 |          – |      – |        – | $0.36 |    $0.12 |     2.2 |
|   2 | codex  |        4 |   1 |        5 |   3 |   2 |        6.1 |    1.1 |    18.4% | $0.34 |    $0.14 |     1.8 |
|   3 | codex  |        8 |   3 |       10 |   7 |   1 |       17.0 |    7.0 |    40.8% | $0.61 |    $0.13 |     3.9 |
|   4 | codex  |        6 |   0 |       11 |   5 |   4 |       13.3 |    2.3 |    15.5% | $0.49 |    $0.16 |     2.9 |
|   5 | codex  |        7 |   2 |       13 |   6 |   2 |       20.2 |    7.2 |    17.7% | $0.54 |    $0.18 |     3.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       19 |       41.5 |   22.5 |    18.8% |       – |
| all sources | Chao2     |        10 |       19 |        5.0 |   22.5 |    18.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                                                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Repeated pulls at a paused mix time grow the trail without bound                                            | src/engine/lanes/pull/trail.ts:45 (Trail.record)                                                       |     – |     0 | medium   |
| D2  | Expired trail entries keep old subjects alive                                                               | src/engine/lanes/pull/trail.ts:42 (Trail.record)                                                       |     – |     0 | medium   |
| D3  | A later pull that clears a channel leaves its earlier value in the trail                                    | src/engine/lanes/pull/trail.ts:106 (poseIn)                                                            |     – |     0 | medium   |
| D4  | Probe rows retain copied nonnumeric values after drop or seek                                               | src/engine/lanes/pull/trail.ts:199 (Probes.release)                                                    |     – |     0 | medium   |
| D5  | Dropped subjects can retarget from their old pull history                                                   | src/engine/lanes/pull/trail.ts:72 (Trail.frames)                                                       |     – |     0 | medium   |
| D6  | A channel named constructor is skipped when reconstructing a pulled pose                                    | src/engine/lanes/pull/trail.ts:102 (poseIn)                                                            |     – |     0 | low      |
| D7  | Pull cannot write a custom rest-less channel containing a numeric tuple                                     | src/engine/lanes/pull/pull.ts:296 (columnsOf)                                                          |     – |     0 | medium   |
| D8  | Pulling inside a subject iterator redirects the outer pull's output                                         | src/engine/lanes/pull/pull.ts:288 (columnsOf)                                                          |     – |     0 | medium   |
| D9  | A numeric-first mixed tuple changes shape or disappears from recorded probes                                | src/engine/lanes/pull/trail.ts:264 (noterFor)                                                          |     – |     0 | low      |
| D10 | Pull history turns a one-axis vector into a scalar                                                          | src/engine/lanes/pull/trail.ts:105 (poseIn)                                                            |     – |     0 | medium   |
| D11 | Pull can use pre-sync state for subjects yielded after a sync.                                              | src/engine/lanes/pull/pull.ts:93 (pull)                                                                |     – |     0 | low      |
| D12 | Pull can reuse an invalidated chain for a later row.                                                        | src/engine/lanes/pull/pull.ts:226 (readAll)                                                            |     – |     0 | medium   |
| D13 | A mix retains output buffers for columns the caller no longer pulls.                                        | src/engine/lanes/pull/pull.ts:302 (columnsOf)                                                          |     – |     0 | medium   |
| D14 | Probe sample rows are never reclaimed when their subjects are garbage-collected.                            | src/engine/lanes/pull/trail.ts:177 (Probes.rowOf)                                                      |     – |     0 | medium   |
| D15 | Pulling other subjects erases the previous sample needed to calculate a sparsely pulled subject's velocity. | src/engine/lanes/pull/trail.ts:38 (Trail.record)                                                       |     – |     0 | medium   |
| D16 | A pre-sync probe can mask all later timed samples during retargeting.                                       | src/engine/lanes/pull/pull.ts:73 (keep)                                                                |     – |     0 | medium   |
| D17 | Pull ignores a custom iterator on an array.                                                                 | src/engine/lanes/pull/pull.ts:106 (pull)                                                               |     – |     0 | low      |
| D18 | Callbacks can grow the input array after pull has checked output capacity.                                  | src/engine/lanes/pull/pull.ts:91 (pull)                                                                |     – |     0 | medium   |
| D19 | A nested pull overwrites the outer pull's partially folded pose.                                            | src/engine/lanes/pull/pull.ts:196 (readAll)                                                            |     – |     0 | medium   |
| D20 | The retarget trail uses the first occurrence of a repeated subject.                                         | src/engine/lanes/pull/trail.ts:133 (poseIn)                                                            |     – |     0 | low      |
| D21 | A reentrant pull can erase the chain remembered by the outer pull.                                          | src/engine/lanes/pull/pull.ts:225 (readAll)                                                            |     – |     0 | medium   |
| D22 | Pull restores a dropped subject's retarget history after a later row drops it                               | src/engine/lanes/pull/pull.ts:149 (pull)                                                               |     – |     0 | medium   |
| D23 | Overlapping output columns corrupt the poses recorded in the trail for retargeting                          | src/engine/lanes/pull/trail.ts:92 (Trail.record)                                                       |     – |     0 | medium   |
| D24 | At-rest status can disagree with the pose the same pull just returned                                       | src/engine/lanes/pull/pull.ts:310 (readAll)                                                            |     – |     0 | medium   |
| D25 | At the same mix time, an older probe sample wins over a newer pull for retargeting                          | src/engine/lanes/pull/pull.ts:175 (pullBatch)                                                          |     – |     0 | medium   |
| D26 | Dropping a subject mid-pull also erases a read of that subject recorded later in the same pull              | src/engine/lanes/pull/trail.ts:77 (Trail.record)                                                       |     – |     0 | medium   |
| D27 | Pull commits a motion for a row that a patch replaces before the row is read                                | src/engine/lanes/pull/pull.ts:208 (markRead)                                                           |     – |     0 | low      |
| D28 | Aliased output columns lose the samples needed for a first retarget.                                        | src/engine/lanes/pull/pull.ts:204 (pullBatch)                                                          |     – |     0 | medium   |
| D29 | Completing an outer pull causes its older row to take precedence over a newer nested read.                  | src/engine/lanes/pull/pull.ts:204 (pullBatch)                                                          |     3 |     3 | medium   |
| D30 | Distinct batches at a paused mix time accumulate in the trail without bound.                                | src/engine/lanes/pull/trail.ts:79 (Trail.record)                                                       |     1 |     5 | medium   |
| D31 | Dropping a subject leaves objects in the pull trail, including objects the trail never sampled.             | src/engine/lanes/pull/trail.ts:148 (Trail.forget)                                                      |     1 |     5 | medium   |
| D32 | Dropping other subjects while mix time is paused can grow the pull trail without bound.                     | src/engine/lanes/pull/trail.ts:159 (Trail.forget)                                                      |     – |     0 | medium   |
| D33 | A pull can commit motion updates for rows it never reaches.                                                 | src/engine/lanes/pull/pull.ts:182 (pullBatch)                                                          |     2 |     2 | medium   |
| D34 | Dropping the last pulled batch leaves its subjects strongly reachable.                                      | src/engine/lanes/pull/pull.ts:155 (pullBatch)                                                          |     4 |     1 | medium   |
| D35 | An aside pull can exempt unread rows from exception rollback                                                | src/engine/lanes/pull/pull.ts:239 (unmark)                                                             |     – |     0 | medium   |
| D36 | A failed column conversion records a pose the caller never received                                         | src/engine/lanes/pull/pull.ts:383 (readAll)                                                            |     – |     0 | medium   |
| D37 | A pull with no sampled channels hides an earlier usable pose                                                | src/engine/lanes/pull/trail.ts:259 (poseIn)                                                            |     – |     0 | medium   |
| D38 | Shrinking the input array in a patch makes pull read a phantom subject                                      | src/engine/lanes/pull/pull.ts:129 (pullBatch)                                                          |     – |     0 | medium   |
| D39 | A later nested read can replace an earlier row in the retarget trail                                        | src/engine/lanes/pull/pull.ts:190 (pullBatch)                                                          |     3 |     3 | medium   |
| D40 | A failed nested pull can preserve a speculative motion update for an unread subject                         | src/engine/lanes/pull/early.ts:102 (Early.undo)                                                        |     – |     0 | medium   |
| D41 | A throwing patch can leave a later motion started on the same subject, because undo does not revert it      | src/engine/lanes/pull/early.ts:103 (Early.undo)                                                        |     – |     0 | medium   |
| D42 | A later throwing row erases the retarget sample for rows already delivered                                  | src/engine/lanes/pull/pull.ts:249 (pullBatch)                                                          |     1 |     3 | medium   |
| D43 | The first retarget can use an unwritten channel only on the general pull path                               | src/engine/lanes/pull/pull.ts:414 (readAll)                                                            |     2 |     2 | medium   |
| D44 | Pulling no columns can replace the poses used for a retarget                                                | src/engine/lanes/pull/pull.ts:414 (readAll)                                                            |     3 |     1 | medium   |
| D45 | A failed pull can unstart a motion that its initialization callback already read                            | src/engine/lanes/pull/early.ts:58 (Early.started) and src/engine/lanes/pull/early.ts:159 (Early.enter) |     3 |     1 | medium   |
| D46 | A cached lane run stamps rest state for an aside                                                            | src/engine/lanes/pull/pull.ts:334 (readAll)                                                            |     3 |     1 | low      |
| D47 | A later row's duration callback can throw before the pull writes its first row                              | src/engine/lanes/pull/pull.ts:211 (pullBatch)                                                          |     5 |     1 | medium   |
| D48 | An earlier patch can observe a motion started for a row the pull has yet to read                            | src/engine/lanes/pull/early.ts:58 (Early.started)                                                      |     5 |     1 | medium   |
