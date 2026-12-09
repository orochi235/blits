# core.history.history: saturation

Repeated blind reviews of the area `core.history.history` (5 files, 913 lines) at the frozen commit
`eb81b040ff`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.5%). The next defect should cost about $0.22. `skulkr scour report core.history.history` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.39 |    $0.04 |     3.0 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.29 |    $0.05 |     2.4 |
|   3 | codex  |        9 |   2 |       16 |   8 |   2 |       26.7 |   10.7 |    21.3% | $0.41 |    $0.07 |     2.4 |
|   4 | codex  |       10 |  10 |       26 |  18 |   2 |       86.8 |   60.8 |    41.9% | $0.73 |    $0.07 |     4.7 |
|   5 | codex  |        8 |   2 |       28 |  14 |   8 |       37.8 |    9.8 |    22.7% | $0.63 |    $0.09 |     4.1 |
|   6 | codex  |        6 |   2 |       30 |  15 |   6 |       45.6 |   15.6 |    23.9% | $0.46 |    $0.10 |     2.3 |
|   7 | codex  |        8 |   3 |       33 |  17 |   5 |       57.8 |   24.8 |    25.0% | $0.51 |    $0.10 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |       18 |       27.4 |    9.4 |    24.7% |       – |
| all sources | Chao2     |        10 |       37 |        7.0 |   18.6 |    19.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                            | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Records paged during prepare can disappear from the restored interval                                           | src/engine/history/paging.ts:206 (prepare)       |     1 |     3 | medium   |
| D2  | Paging drops marks that match a combined name and tag query                                                     | src/engine/history/paging.ts:194 (endMarks)      |     1 |     3 | medium   |
| D3  | A recent seek can discard the marks that displaced its valid anchor                                             | src/engine/history/paging.ts:141 (pageTransport) |     1 |     1 | medium   |
| D4  | A paged frame at the memory floor cannot be loaded by its time                                                  | src/engine/history/paging.ts:205 (prepare)       |     1 |     1 | medium   |
| D5  | Paging an announcement freezes its time on later tape replays                                                   | src/engine/history/paging.ts:151 (pageTransport) |     – |     0 | medium   |
| D6  | A failed store write permanently drops transport frames                                                         | src/engine/history/paging.ts:134 (pageTransport) |     3 |     1 | medium   |
| D7  | Paging a frame's send count erases its rebuild marker                                                           | src/engine/history/paging.ts:100 (pageOut)       |     – |     0 | medium   |
| D8  | Mark listings omit paged announcements inside the requested time range.                                         | src/engine/history/paging.ts:165 (pageTransport) |     7 |     1 | medium   |
| D9  | A large eviction batch can throw after writing to the store.                                                    | src/engine/history/paging.ts:117 (page)          |     – |     0 | low      |
| D10 | Preparing NaN can make all subsequent history checks fail.                                                      | src/engine/history/paging.ts:207 (prepare)       |     – |     0 | low      |
| D11 | Declared host fields that shadow Object.prototype are missing from history                                      | src/engine/history/history.ts:264 (recordHost)   |     1 |     3 | medium   |
| D12 | Distinct paused frames overwrite one another's recorded input                                                   | src/engine/history/history.ts:288 (recordInput)  |     1 |     3 | medium   |
| D13 | Host history suppresses changes to Date values                                                                  | src/engine/history/history.ts:55 (equal)         |     1 |     3 | medium   |
| D14 | A long pause retains host snapshots after their frames expire                                                   | src/engine/history/history.ts:272 (recordHost)   |     1 |     2 | medium   |
| D15 | A historical motion read can keep a backdated set made after its frame                                          | src/engine/history/then.ts:30 (sampleThen)       |     1 |     1 | medium   |
| D16 | A historical motion read silently skips pending backdated changes                                               | src/engine/history/then.ts:44 (sampleThen)       |     1 |     3 | medium   |
| D17 | An in-flight prepare can restore records from a discarded future                                                | src/engine/history/paging.ts:204 (prepare)       |     2 |     1 | medium   |
| D18 | Paged frames at the memory boundary cannot be loaded by frame number                                            | src/engine/history/frames.ts:48 (Frames.shed)    |     2 |     1 | medium   |
| D19 | Voice control history grows without bound while the mix is paused                                               | src/engine/history/history.ts:87 (noted)         |     2 |     2 | medium   |
| D20 | Band history grows without bound across paused frames                                                           | src/engine/history/history.ts:306 (recordBands)  |     2 |     1 | medium   |
| D21 | Paging control history loses the control version shown by an archived frame.                                    | src/engine/history/paging.ts:101 (pageOut)       |     3 |     3 | medium   |
| D22 | Numbered projections lose earlier input readings while the clock is paused                                      | src/engine/history/history.ts:265 (recordInput)  |     – |     0 | medium   |
| D23 | Host history misses a field whose undefined-valued key changes                                                  | src/engine/history/history.ts:45 (same)          |     – |     0 | medium   |
| D24 | Prototype-named host fields are never recorded                                                                  | src/engine/history/history.ts:245 (recordHost)   |     – |     0 | low      |
| D25 | Host history treats different Date values as unchanged                                                          | src/engine/history/history.ts:45 (same)          |     – |     0 | medium   |
| D26 | A cyclic host field makes the second recording throw                                                            | src/engine/history/history.ts:51 (same)          |     – |     0 | medium   |
| D27 | Repeated syncs at one host timestamp accumulate frames without a bound                                          | src/engine/history/frames.ts:43 (Frames.push)    |     – |     0 | medium   |
| D28 | A paused mix retains every band transition after its frames expire                                              | src/engine/history/history.ts:303 (recordBands)  |     – |     0 | medium   |
| D29 | Expired subject leavings stay attached to long-lived voices                                                     | src/engine/history/history.ts:432 (leave)        |     – |     0 | medium   |
| D30 | Live host updates grow host history without bound during a pause.                                               | src/engine/history/history.ts:247 (recordHost)   |     – |     0 | medium   |
| D31 | Handle writes grow voice control history without bound during a pause.                                          | src/engine/history/history.ts:75 (noted)         |     – |     0 | medium   |
| D32 | Host history treats negative and positive zero as the same value.                                               | src/engine/history/history.ts:46 (same)          |     – |     0 | low      |
| D33 | Host history treats different Map values as unchanged.                                                          | src/engine/history/history.ts:48 (same)          |     – |     0 | medium   |
| D34 | Restoring a collected object subject creates state for a primitive subject                                      | src/engine/history/paging.ts:83 (Keys.subject)   |     4 |     2 | medium   |
| D35 | Subjects dropped while paused keep their records after their frames expire                                      | src/engine/history/history.ts:495 (leave)        |     4 |     1 | medium   |
| D36 | Earlier frames from a completed pause stop aging by host time                                                   | src/engine/history/frames.ts:37 (Frames.push)    |     4 |     2 | medium   |
| D37 | A store load can omit the exact paused frame requested                                                          | src/engine/history/paging.ts:228 (prepare)       |     4 |     3 | medium   |
| D38 | Host recording breaks reference identity between declared fields                                                | src/engine/history/history.ts:290 (recordHost)   |     4 |     4 | medium   |
| D39 | A store write failure discards input, band and host history before a retry                                      | src/engine/history/history.ts:115 (older)        |     4 |     4 | medium   |
| D40 | A later tween change makes past projections recompute an already-recorded duration                              | src/engine/history/then.ts:19 (sampleThen)       |     4 |     1 | medium   |
| D41 | Paging two departures of one subject in the same frame loses the original life                                  | src/engine/history/paging.ts:91 (pageOut)        |     4 |     1 | medium   |
| D42 | A seek during an async prepare makes it resolve without preparing the requested time                            | src/engine/history/paging.ts:229 (prepare)       |     4 |     1 | medium   |
| D43 | Driver replay comparisons treat -0 and +0 as equal                                                              | src/engine/history/history.ts:55 (equal)         |     4 |     1 | low      |
| D44 | Pruning control history during a pause removes the control value that the oldest retained frame shows           | src/engine/history/history.ts:129 (prunePaused)  |     5 |     3 | medium   |
| D45 | Repeated syncs at an unchanged host time discard recent frame numbers                                           | src/engine/history/frames.ts:45 (Frames.push)    |     5 |     2 | low      |
| D46 | A valid keyOf callback cannot page boolean subjects                                                             | src/engine/history/paging.ts:68 (Keys.key)       |     6 |     1 | low      |
| D47 | Touching host data after a probe overwrites the frame's first host snapshot                                     | src/engine/history/history.ts:293 (recordHost)   |     6 |     1 | medium   |
| D48 | With an every-frame history interval, remembered snapshots pile up for the whole pause instead of being bounded | src/engine/history/history.ts:431 (remember)     |     7 |     1 | medium   |
| D49 | A historical motion read shows a sleeping change in frames before the change woke                               | src/engine/history/then.ts:16 (sampleThen)       |     7 |     1 | medium   |
