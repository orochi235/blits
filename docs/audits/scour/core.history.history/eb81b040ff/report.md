# core.history.history: saturation

Repeated blind reviews of the area `core.history.history` (3 files, 913 lines) at the frozen commit
`eb81b040ff`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D65 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr ledger report core.history.history` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |   6 |       10 |  10 |   0 |          – |      – |        – | $0.39 |    $0.04 |     3.0 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.29 |    $0.05 |     2.4 |
|   3 | codex  |        9 |   1 |       16 |   8 |   2 |       26.7 |   10.7 |    21.3% | $0.41 |    $0.07 |     2.4 |
|   4 | codex  |       10 |  10 |       25 |  17 |   2 |       79.2 |   54.2 |    40.4% | $0.73 |    $0.07 |     4.7 |
|   5 | codex  |        8 |   2 |       27 |  14 |   7 |       38.2 |   11.2 |    24.3% | $0.63 |    $0.09 |     4.1 |
|   6 | codex  |        6 |   2 |       29 |  15 |   5 |       47.8 |   18.8 |    25.5% | $0.46 |    $0.10 |     2.3 |
|   7 | codex  |        8 |   2 |       32 |  17 |   4 |       63.0 |   31.0 |    26.3% | $0.51 |    $0.11 |     2.8 |
|   8 | codex  |        6 |   6 |       38 |  23 |   4 |       95.9 |   57.9 |    33.2% | $0.60 |    $0.11 |     3.4 |
|   9 | codex  |        5 |   3 |       41 |  24 |   6 |       83.7 |   42.7 |    31.8% | $0.34 |    $0.11 |     2.0 |
|  10 | codex  |        7 |   3 |       44 |  24 |   8 |       76.4 |   32.4 |    28.6% | $0.42 |    $0.11 |     2.4 |
|  11 | codex  |        6 |   2 |       46 |  26 |   6 |       97.2 |   51.2 |    29.9% | $0.38 |    $0.11 |     2.2 |
|  12 | codex  |        5 |   0 |       46 |  25 |   6 |       93.7 |   47.7 |    27.2% | $0.44 |    $0.12 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       14 |       26.8 |   12.8 |    25.4% |       – |
| all sources | Chao2     |        15 |       50 |       12.0 |   36.5 |    22.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                                    | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Records paged during prepare can disappear from the restored interval                                           | src/engine/history/paging.ts:206 (prepare)               |     1 |     3 | medium   |
| D2  | Paging drops marks that match a combined name and tag query                                                     | src/engine/history/paging.ts:194 (endMarks)              |     1 |     3 | medium   |
| D3  | A recent seek can discard the marks that displaced its valid anchor                                             | src/engine/history/paging.ts:141 (pageTransport)         |     1 |     1 | medium   |
| D4  | A paged frame at the memory floor cannot be loaded by its time                                                  | src/engine/history/paging.ts:205 (prepare)               |     1 |     1 | medium   |
| D5  | Paging an announcement freezes its time on later tape replays                                                   | src/engine/history/paging.ts:151 (pageTransport)         |     – |     0 | medium   |
| D6  | A failed store write permanently drops transport frames                                                         | src/engine/history/paging.ts:134 (pageTransport)         |     3 |     1 | medium   |
| D7  | Paging a frame's send count erases its rebuild marker                                                           | src/engine/history/paging.ts:100 (pageOut)               |     – |     0 | medium   |
| D8  | Mark listings omit paged announcements inside the requested time range.                                         | src/engine/history/paging.ts:165 (pageTransport)         |     7 |     1 | medium   |
| D9  | A large eviction batch can throw after writing to the store.                                                    | src/engine/history/paging.ts:117 (page)                  |     – |     0 | low      |
| D10 | Preparing NaN can make all subsequent history checks fail.                                                      | src/engine/history/paging.ts:207 (prepare)               |     – |     0 | low      |
| D11 | Declared host fields that shadow Object.prototype are missing from history                                      | src/engine/history/history.ts:264 (recordHost)           |     1 |     3 | medium   |
| D12 | Distinct paused frames overwrite one another's recorded input                                                   | src/engine/history/history.ts:288 (recordInput)          |     1 |     3 | medium   |
| D13 | Host history suppresses changes to Date values                                                                  | src/engine/history/history.ts:55 (equal)                 |     1 |     3 | medium   |
| D14 | A long pause retains host snapshots after their frames expire                                                   | src/engine/history/history.ts:272 (recordHost)           |     1 |     2 | medium   |
| D15 | A historical motion read can keep a backdated set made after its frame                                          | src/engine/history/then.ts:30 (sampleThen)               |     1 |     1 | medium   |
| D16 | A historical motion read silently skips pending backdated changes                                               | src/engine/history/then.ts:44 (sampleThen)               |     1 |     3 | medium   |
| D17 | An in-flight prepare can restore records from a discarded future                                                | src/engine/history/paging.ts:204 (prepare)               |     2 |     1 | medium   |
| D18 | Paged frames at the memory boundary cannot be loaded by frame number                                            | src/engine/history/frames.ts:48 (Frames.shed)            |     2 |     1 | medium   |
| D19 | Voice control history grows without bound while the mix is paused                                               | src/engine/history/history.ts:87 (noted)                 |     2 |     2 | medium   |
| D20 | Band history grows without bound across paused frames                                                           | src/engine/history/history.ts:306 (recordBands)          |     2 |     1 | medium   |
| D21 | Paging control history loses the control version shown by an archived frame.                                    | src/engine/history/paging.ts:101 (pageOut)               |     3 |     3 | medium   |
| D22 | Numbered projections lose earlier input readings while the clock is paused                                      | src/engine/history/history.ts:265 (recordInput)          |     – |     0 | medium   |
| D23 | Host history misses a field whose undefined-valued key changes                                                  | src/engine/history/history.ts:45 (same)                  |     – |     0 | medium   |
| D24 | Prototype-named host fields are never recorded                                                                  | src/engine/history/history.ts:245 (recordHost)           |     – |     0 | low      |
| D25 | Host history treats different Date values as unchanged                                                          | src/engine/history/history.ts:45 (same)                  |     – |     0 | medium   |
| D26 | A cyclic host field makes the second recording throw                                                            | src/engine/history/history.ts:51 (same)                  |     – |     0 | medium   |
| D27 | Repeated syncs at one host timestamp accumulate frames without a bound                                          | src/engine/history/frames.ts:43 (Frames.push)            |     – |     0 | medium   |
| D28 | A paused mix retains every band transition after its frames expire                                              | src/engine/history/history.ts:303 (recordBands)          |     – |     0 | medium   |
| D29 | Expired subject leavings stay attached to long-lived voices                                                     | src/engine/history/history.ts:432 (leave)                |     – |     0 | medium   |
| D30 | Live host updates grow host history without bound during a pause.                                               | src/engine/history/history.ts:247 (recordHost)           |     – |     0 | medium   |
| D31 | Handle writes grow voice control history without bound during a pause.                                          | src/engine/history/history.ts:75 (noted)                 |     – |     0 | medium   |
| D32 | Host history treats negative and positive zero as the same value.                                               | src/engine/history/history.ts:46 (same)                  |     – |     0 | low      |
| D33 | Host history treats different Map values as unchanged.                                                          | src/engine/history/history.ts:48 (same)                  |     – |     0 | medium   |
| D34 | Restoring a collected object subject creates state for a primitive subject                                      | src/engine/history/paging.ts:83 (Keys.subject)           |     4 |     2 | medium   |
| D35 | Subjects dropped while paused keep their records after their frames expire                                      | src/engine/history/history.ts:495 (leave)                |     4 |     1 | medium   |
| D36 | Earlier frames from a completed pause stop aging by host time                                                   | src/engine/history/frames.ts:37 (Frames.push)            |     4 |     3 | medium   |
| D37 | A store load can omit the exact paused frame requested                                                          | src/engine/history/paging.ts:228 (prepare)               |     4 |     3 | medium   |
| D38 | Host recording breaks reference identity between declared fields                                                | src/engine/history/history.ts:290 (recordHost)           |     4 |     4 | medium   |
| D39 | A store write failure discards input, band and host history before a retry                                      | src/engine/history/history.ts:115 (older)                |     4 |     4 | medium   |
| D40 | A later tween change makes past projections recompute an already-recorded duration                              | src/engine/history/then.ts:19 (sampleThen)               |     4 |     1 | medium   |
| D41 | Paging two departures of one subject in the same frame loses the original life                                  | src/engine/history/paging.ts:91 (pageOut)                |     4 |     1 | medium   |
| D42 | A seek during an async prepare makes it resolve without preparing the requested time                            | src/engine/history/paging.ts:229 (prepare)               |     4 |     1 | medium   |
| D43 | Driver replay comparisons treat -0 and +0 as equal                                                              | src/engine/history/history.ts:55 (equal)                 |     4 |     1 | low      |
| D44 | Pruning control history during a pause removes the control value that the oldest retained frame shows           | src/engine/history/history.ts:129 (prunePaused)          |     5 |     3 | medium   |
| D45 | Repeated syncs at an unchanged host time discard recent frame numbers                                           | src/engine/history/frames.ts:45 (Frames.push)            |     5 |     2 | low      |
| D46 | A valid keyOf callback cannot page boolean subjects                                                             | src/engine/history/paging.ts:68 (Keys.key)               |     6 |     1 | low      |
| D47 | Touching host data after a probe overwrites the frame's first host snapshot                                     | src/engine/history/history.ts:293 (recordHost)           |     6 |     1 | medium   |
| D48 | With an every-frame history interval, remembered snapshots pile up for the whole pause instead of being bounded | src/engine/history/history.ts:431 (remember)             |     7 |     1 | medium   |
| D49 | A historical motion read shows a sleeping change in frames before the change woke                               | src/engine/history/then.ts:16 (sampleThen)               |     7 |     1 | medium   |
| D50 | Scoped touches keep allocating history frames after rendering stops probing.                                    | src/engine/history/host-touches.ts:28 (touchHost)        |     – |     0 | medium   |
| D51 | Scoped host snapshots accumulate during a long pause despite active probing.                                    | src/engine/history/host-touches.ts:55 (pruneHostTouches) |     – |     0 | medium   |
| D52 | Replayed touch frames cannot page a replacement snapshot.                                                       | src/engine/history/host-touches.ts:75 (restoreHostTouch) |     – |     0 | medium   |
| D53 | A second touch in one frame erases the host value used by the first step.                                       | src/engine/history/host-touches.ts:46 (recordHostTouch)  |     – |     0 | medium   |
| D54 | Scoped host records lose their object identity when collection precedes paging.                                 | src/engine/history/host-touches.ts:58 (pruneHostTouches) |     – |     0 | medium   |
| D55 | Historical projection recomputes the bounds of an already committed glide.                                      | src/engine/history/then.ts:34 (sampleThen)               |     – |     0 | medium   |
| D56 | A historical motion read can keep a backdated set made after its frame                                          | src/engine/history/then.ts:30 (sampleThen)               |     – |     0 | medium   |
| D57 | A historical motion read silently skips pending backdated changes                                               | src/engine/history/then.ts:44 (sampleThen)               |     – |     0 | medium   |
| D58 | A backdated future motion change can become the starting state of an earlier projection                         | src/engine/history/then.ts:30 (sampleThen)               |     – |     0 | medium   |
| D59 | Historical motion projection can cache initial runs for every requested ID.                                     | src/engine/history/then.ts:25 (sampleThen)               |     – |     0 | medium   |
| D60 | Historical motion sampling drops untimed changes already made by the cut.                                       | src/engine/history/then.ts:36 (sampleThen)               |     – |     0 | medium   |
| D61 | A later tween change makes past projections recompute an already-recorded duration                              | src/engine/history/then.ts:19 (sampleThen)               |     – |     0 | medium   |
| D62 | A historical motion read shows a sleeping change in frames before the change woke                               | src/engine/history/then.ts:16 (sampleThen)               |     – |     0 | medium   |
| D63 | Input, control, host and band logs retain entries for discarded paused frames                                   | src/engine/history/history.ts:118 (prunePaused)          |     8 |     4 | medium   |
| D64 | Every-frame snapshots retain copies for discarded paused frames                                                 | src/engine/history/history.ts:533 (remember)             |     8 |     1 | medium   |
| D65 | An off-grid pause disables pruning of per-mix history                                                           | src/engine/history/history.ts:124 (prunePaused)          |     8 |     5 | medium   |
| D66 | Repeated probes can accumulate unlimited snapshots in one numbered frame                                        | src/engine/history/history.ts:570 (remember)             |     8 |     2 | medium   |
| D67 | Handle writes accumulate control records without bound while sync is stopped                                    | src/engine/history/history.ts:104 (noteControls)         |     8 |     4 | medium   |
| D68 | History snapshots throw on callable pose values accepted by replacement channels                                | src/engine/history/history.ts:494 (snapOf)               |     8 |     1 | medium   |
| D69 | The driver checker treats different Date, Map, and Set values as equal                                          | src/engine/history/history.ts:55 (equal)                 |     9 |     1 | medium   |
| D70 | Paused frames removed from the middle of memory never reach the history store                                   | src/engine/history/frames.ts:48 (Frames.push)            |     9 |     3 | medium   |
| D71 | Replaying a weight write can move it before the frame's recorded read                                           | src/engine/history/history.ts:104 (noteControls)         |     9 |     2 | medium   |
| D72 | Paused input, host and band changes can be pruned before their numbered frames are paged to the store           | src/engine/history/history.ts:132 (prunePaused)          |    10 |     1 | medium   |
| D73 | A seek keeps rest spells from the discarded future                                                              | src/engine/history/history.ts:158 (restedBy)             |    10 |     1 | medium   |
| D74 | Driver checks miss changes in shared references inside plain output                                             | src/engine/history/history.ts:63 (equal)                 |    10 |     1 | low      |
| D75 | Grid sampling drops journals for frames still in the history window                                             | src/engine/history/history.ts:132 (past)                 |    11 |     1 | medium   |
| D76 | The first scoped host refresh in a paused frame can become the mix-wide snapshot                                | src/engine/history/history.ts:357 (recordHost)           |    11 |     1 | medium   |
