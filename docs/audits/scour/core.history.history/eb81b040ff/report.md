# core.history.history: saturation

Repeated blind reviews of the area `core.history.history` (5 files, 913 lines) at the frozen commit
`eb81b040ff`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.6%). The next defect should cost about $0.18. `skulkr scour report core.history.history` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.39 |    $0.04 |     3.0 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.29 |    $0.05 |     2.4 |
|   3 | codex  |        9 |   2 |       16 |   8 |   2 |       26.7 |   10.7 |    21.3% | $0.41 |    $0.07 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       21 |       34.9 |   13.9 |    18.6% |       – |
| all sources | Chao2     |         6 |       21 |        3.0 |   13.9 |    18.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                       | where                                            | first | codex | severity |
|-----|------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Records paged during prepare can disappear from the restored interval        | src/engine/history/paging.ts:206 (prepare)       |     1 |     3 | medium   |
| D2  | Paging drops marks that match a combined name and tag query                  | src/engine/history/paging.ts:194 (endMarks)      |     1 |     3 | medium   |
| D3  | A recent seek can discard the marks that displaced its valid anchor          | src/engine/history/paging.ts:141 (pageTransport) |     1 |     1 | medium   |
| D4  | A paged frame at the memory floor cannot be loaded by its time               | src/engine/history/paging.ts:205 (prepare)       |     1 |     1 | medium   |
| D5  | Paging an announcement freezes its time on later tape replays                | src/engine/history/paging.ts:151 (pageTransport) |     – |     0 | medium   |
| D6  | A failed store write permanently drops transport frames                      | src/engine/history/paging.ts:134 (pageTransport) |     3 |     1 | medium   |
| D7  | Paging a frame's send count erases its rebuild marker                        | src/engine/history/paging.ts:100 (pageOut)       |     – |     0 | medium   |
| D8  | Mark listings omit paged announcements inside the requested time range.      | src/engine/history/paging.ts:165 (pageTransport) |     – |     0 | medium   |
| D9  | A large eviction batch can throw after writing to the store.                 | src/engine/history/paging.ts:117 (page)          |     – |     0 | low      |
| D10 | Preparing NaN can make all subsequent history checks fail.                   | src/engine/history/paging.ts:207 (prepare)       |     – |     0 | low      |
| D11 | Declared host fields that shadow Object.prototype are missing from history   | src/engine/history/history.ts:264 (recordHost)   |     1 |     3 | medium   |
| D12 | Distinct paused frames overwrite one another's recorded input                | src/engine/history/history.ts:288 (recordInput)  |     1 |     3 | medium   |
| D13 | Host history suppresses changes to Date values                               | src/engine/history/history.ts:55 (equal)         |     1 |     3 | medium   |
| D14 | A long pause retains host snapshots after their frames expire                | src/engine/history/history.ts:272 (recordHost)   |     1 |     2 | medium   |
| D15 | A historical motion read can keep a backdated set made after its frame       | src/engine/history/then.ts:30 (sampleThen)       |     1 |     1 | medium   |
| D16 | A historical motion read silently skips pending backdated changes            | src/engine/history/then.ts:44 (sampleThen)       |     1 |     3 | medium   |
| D17 | An in-flight prepare can restore records from a discarded future             | src/engine/history/paging.ts:204 (prepare)       |     2 |     1 | medium   |
| D18 | Paged frames at the memory boundary cannot be loaded by frame number         | src/engine/history/frames.ts:48 (Frames.shed)    |     2 |     1 | medium   |
| D19 | Voice control history grows without bound while the mix is paused            | src/engine/history/history.ts:87 (noted)         |     2 |     2 | medium   |
| D20 | Band history grows without bound across paused frames                        | src/engine/history/history.ts:306 (recordBands)  |     2 |     1 | medium   |
| D21 | Paging control history loses the control version shown by an archived frame. | src/engine/history/paging.ts:101 (pageOut)       |     3 |     1 | medium   |
