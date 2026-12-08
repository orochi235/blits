# core.history.unpage: saturation

Repeated blind reviews of the area `core.history.unpage` (2 files, 555 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.08. `skulkr scour report core.history.unpage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.3 |
|   2 | codex  |        9 |   3 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.32 |    $0.04 |     2.9 |
|   3 | codex  |       11 |   4 |       18 |  11 |   1 |       36.3 |   18.3 |    32.5% | $0.35 |    $0.05 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       36.3 |   18.3 |    32.5% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |   18.3 |    32.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Frames from an unordered store can become unseekable                                                 | src/engine/history/unpage.ts:151 (unpageTransport) |     1 |     3 | medium   |
| D2  | Records paged during prepare can disappear from the restored interval                                | src/engine/history/paging.ts:206 (prepare)         |     1 |     3 | medium   |
| D3  | A pending prepare can bring discarded history back after a cut                                       | src/engine/history/unpage.ts:117 (cut)             |     1 |     3 | medium   |
| D4  | Paging drops marks that match a combined name and tag query                                          | src/engine/history/paging.ts:194 (endMarks)        |     1 |     3 | medium   |
| D5  | A recent seek can discard the marks that displaced its valid anchor                                  | src/engine/history/paging.ts:141 (pageTransport)   |     1 |     3 | medium   |
| D6  | A paged frame at the memory floor cannot be loaded by its time                                       | src/engine/history/paging.ts:205 (prepare)         |     1 |     3 | medium   |
| D7  | Paging an announcement freezes its time on later tape replays                                        | src/engine/history/paging.ts:151 (pageTransport)   |     1 |     1 | medium   |
| D8  | A failed store write permanently drops transport frames                                              | src/engine/history/paging.ts:134 (pageTransport)   |     1 |     1 | medium   |
| D9  | A seek before the retained store range mutates history before failing                                | src/engine/history/unpage.ts:25 (cover)            |     1 |     1 | medium   |
| D10 | A mark can be restored twice when it was paged again after prepare                                   | src/engine/history/unpage.ts:153 (unpageTransport) |     1 |     1 | medium   |
| D11 | Frame preflight accepts impossible frame numbers and defers the error                                | src/engine/history/unpage.ts:102 (reachable)       |     1 |     2 | low      |
| D12 | Paging a frame's send count erases its rebuild marker                                                | src/engine/history/paging.ts:100 (pageOut)         |     2 |     1 | medium   |
| D13 | A time-based store can satisfy its load contract while omitting the paused frame requested by number | src/engine/history/unpage.ts:38 (coverFrame)       |     2 |     1 | medium   |
| D14 | Dropping and reprobing in one frame restores the new snapshot to the dropped record                  | src/engine/history/unpage.ts:326 (lives)           |     2 |     1 | medium   |
| D15 | Mark listings omit paged announcements inside the requested time range.                              | src/engine/history/paging.ts:165 (pageTransport)   |     3 |     1 | medium   |
| D16 | A large eviction batch can throw after writing to the store.                                         | src/engine/history/paging.ts:117 (page)            |     3 |     1 | low      |
| D17 | Rewinding a released motion run can resurrect a collected object as a string subject.                | src/engine/history/unpage.ts:280 (unpageVoice)     |     3 |     1 | low      |
| D18 | Preparing NaN can make all subsequent history checks fail.                                           | src/engine/history/paging.ts:207 (prepare)         |     3 |     1 | low      |
