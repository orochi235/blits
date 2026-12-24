# core.lanes.pull.trail: saturation

Repeated blind reviews of the area `core.lanes.pull.trail` (4 files, 911 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.10. `skulkr scour report core.lanes.pull.trail` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.23 |    $0.05 |     1.8 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.20 |    $0.06 |     1.6 |
|   3 | codex  |        5 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.20 |    $0.08 |     1.2 |
|   4 | codex  |        6 |   4 |       12 |   8 |   1 |       22.5 |   10.5 |    35.2% | $0.29 |    $0.08 |     1.8 |
|   5 | codex  |        5 |   3 |       15 |  11 |   1 |       37.0 |   22.0 |    40.5% | $0.24 |    $0.08 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |        9 |       15.1 |    6.1 |    40.5% |       – |
| all sources | Chao2     |        11 |       22 |        5.0 |   13.1 |    27.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                                                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Whole-pose probe history drops present NaN values.                                                          | src/engine/lanes/pull/probes.ts:183 (noterFor)                                                 |     – |     0 | medium   |
| D2  | Zero-width probe channels can overwrite the next subject's timestamp.                                       | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                 |     – |     0 | low      |
| D3  | Probe history can keep object subjects alive through their sampled values.                                  | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                 |     – |     0 | medium   |
| D4  | Recording a valid object-valued probe can throw when the value contains a callback property.                | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                 |     – |     0 | medium   |
| D5  | Probe history stores live Map references, so later mutations can change previously recorded values.         | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                 |     – |     0 | medium   |
| D6  | Pull history drops a zero-width vector even when it is present                                              | src/engine/lanes/pull/sample.ts:8 (valueAt)                                                    |     – |     0 | low      |
| D7  | A kept probe callback holds a reference to its subject, so the subject's probe row is never collected       | src/engine/lanes/pull/probes.ts:194 (noterFor), src/engine/lanes/pull/probes.ts:225 (noteLoop) |     – |     0 | medium   |
| D8  | Repeated pulls at a paused mix time grow the trail without bound                                            | src/engine/lanes/pull/trail.ts:45 (Trail.record)                                               |     – |     0 | medium   |
| D9  | Expired trail entries keep old subjects alive                                                               | src/engine/lanes/pull/trail.ts:42 (Trail.record)                                               |     – |     0 | medium   |
| D10 | A later pull that clears a channel leaves its earlier value in the trail                                    | src/engine/lanes/pull/trail.ts:106 (poseIn)                                                    |     – |     0 | medium   |
| D11 | Probe rows retain copied nonnumeric values after drop or seek                                               | src/engine/lanes/pull/trail.ts:199 (Probes.release)                                            |     – |     0 | medium   |
| D12 | Dropped subjects can retarget from their old pull history                                                   | src/engine/lanes/pull/trail.ts:72 (Trail.frames)                                               |     – |     0 | medium   |
| D13 | A channel named constructor is skipped when reconstructing a pulled pose                                    | src/engine/lanes/pull/trail.ts:102 (poseIn)                                                    |     – |     0 | low      |
| D14 | Pull cannot write a custom rest-less channel containing a numeric tuple                                     | src/engine/lanes/pull/pull.ts:296 (columnsOf)                                                  |     – |     0 | medium   |
| D15 | Pulling inside a subject iterator redirects the outer pull's output                                         | src/engine/lanes/pull/pull.ts:288 (columnsOf)                                                  |     – |     0 | medium   |
| D16 | A numeric-first mixed tuple changes shape or disappears from recorded probes                                | src/engine/lanes/pull/trail.ts:264 (noterFor)                                                  |     – |     0 | low      |
| D17 | Pull history turns a one-axis vector into a scalar                                                          | src/engine/lanes/pull/trail.ts:105 (poseIn)                                                    |     – |     0 | medium   |
| D18 | Pull can use pre-sync state for subjects yielded after a sync.                                              | src/engine/lanes/pull/pull.ts:93 (pull)                                                        |     – |     0 | low      |
| D19 | Pull can reuse an invalidated chain for a later row.                                                        | src/engine/lanes/pull/pull.ts:226 (readAll)                                                    |     – |     0 | medium   |
| D20 | A mix retains output buffers for columns the caller no longer pulls.                                        | src/engine/lanes/pull/pull.ts:302 (columnsOf)                                                  |     – |     0 | medium   |
| D21 | Probe sample rows are never reclaimed when their subjects are garbage-collected.                            | src/engine/lanes/pull/trail.ts:177 (Probes.rowOf)                                              |     – |     0 | medium   |
| D22 | Pulling other subjects erases the previous sample needed to calculate a sparsely pulled subject's velocity. | src/engine/lanes/pull/trail.ts:38 (Trail.record)                                               |     – |     0 | medium   |
| D23 | A pre-sync probe can mask all later timed samples during retargeting.                                       | src/engine/lanes/pull/pull.ts:73 (keep)                                                        |     – |     0 | medium   |
| D24 | Pull ignores a custom iterator on an array.                                                                 | src/engine/lanes/pull/pull.ts:106 (pull)                                                       |     – |     0 | low      |
| D25 | Callbacks can grow the input array after pull has checked output capacity.                                  | src/engine/lanes/pull/pull.ts:91 (pull)                                                        |     – |     0 | medium   |
| D26 | A nested pull overwrites the outer pull's partially folded pose.                                            | src/engine/lanes/pull/pull.ts:196 (readAll)                                                    |     – |     0 | medium   |
| D27 | The retarget trail uses the first occurrence of a repeated subject.                                         | src/engine/lanes/pull/trail.ts:133 (poseIn)                                                    |     – |     0 | low      |
| D28 | A reentrant pull can erase the chain remembered by the outer pull.                                          | src/engine/lanes/pull/pull.ts:225 (readAll)                                                    |     – |     0 | medium   |
| D29 | Pull restores a dropped subject's retarget history after a later row drops it                               | src/engine/lanes/pull/pull.ts:149 (pull)                                                       |     – |     0 | medium   |
| D30 | Overlapping output columns corrupt the poses recorded in the trail for retargeting                          | src/engine/lanes/pull/trail.ts:92 (Trail.record)                                               |     – |     0 | medium   |
| D31 | At-rest status can disagree with the pose the same pull just returned                                       | src/engine/lanes/pull/pull.ts:310 (readAll)                                                    |     – |     0 | medium   |
| D32 | At the same mix time, an older probe sample wins over a newer pull for retargeting                          | src/engine/lanes/pull/pull.ts:175 (pullBatch)                                                  |     – |     0 | medium   |
| D33 | Dropping a subject mid-pull also erases a read of that subject recorded later in the same pull              | src/engine/lanes/pull/trail.ts:77 (Trail.record)                                               |     – |     0 | medium   |
| D34 | Pull commits a motion for a row that a patch replaces before the row is read                                | src/engine/lanes/pull/pull.ts:208 (markRead)                                                   |     – |     0 | low      |
| D35 | Aliased output columns lose the samples needed for a first retarget.                                        | src/engine/lanes/pull/pull.ts:204 (pullBatch)                                                  |     1 |     3 | medium   |
| D36 | Completing an outer pull causes its older row to take precedence over a newer nested read.                  | src/engine/lanes/pull/pull.ts:204 (pullBatch)                                                  |     1 |     1 | medium   |
| D37 | Distinct batches at a paused mix time accumulate in the trail without bound.                                | src/engine/lanes/pull/trail.ts:79 (Trail.record)                                               |     1 |     5 | medium   |
| D38 | Dropping a subject leaves objects in the pull trail, including objects the trail never sampled.             | src/engine/lanes/pull/trail.ts:148 (Trail.forget)                                              |     1 |     5 | medium   |
| D39 | Pull history reconstructs an absent zero-width channel as a present empty vector.                           | src/engine/lanes/pull/sample.ts:8 (valueAt)                                                    |     1 |     2 | low      |
| D40 | Dropping other subjects while mix time is paused can grow the pull trail without bound.                     | src/engine/lanes/pull/trail.ts:159 (Trail.forget)                                              |     2 |     1 | medium   |
| D41 | A pull can commit motion updates for rows it never reaches.                                                 | src/engine/lanes/pull/pull.ts:182 (pullBatch)                                                  |     2 |     1 | medium   |
| D42 | Dropping the last pulled batch leaves its subjects strongly reachable.                                      | src/engine/lanes/pull/pull.ts:155 (pullBatch)                                                  |     3 |     1 | medium   |
| D43 | Generated probe recording throws for a multi-axis channel                                                   | src/engine/lanes/pull/probes.ts:210 (noterFor)                                                 |     4 |     1 | high     |
| D44 | An aside pull can exempt unread rows from exception rollback                                                | src/engine/lanes/pull/pull.ts:239 (unmark)                                                     |     4 |     1 | medium   |
| D45 | A failed column conversion records a pose the caller never received                                         | src/engine/lanes/pull/pull.ts:383 (readAll)                                                    |     4 |     1 | medium   |
| D46 | Seeking invalidates probe samples while retaining their nonnumeric copies                                   | src/engine/lanes/pull/probes.ts:141 (Probes.clear)                                             |     4 |     1 | medium   |
| D47 | A pull with no sampled channels hides an earlier usable pose                                                | src/engine/lanes/pull/trail.ts:259 (poseIn)                                                    |     5 |     1 | medium   |
| D48 | Shrinking the input array in a patch makes pull read a phantom subject                                      | src/engine/lanes/pull/pull.ts:129 (pullBatch)                                                  |     5 |     1 | medium   |
| D49 | A later nested read can replace an earlier row in the retarget trail                                        | src/engine/lanes/pull/pull.ts:190 (pullBatch)                                                  |     5 |     1 | medium   |
