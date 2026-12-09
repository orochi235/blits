# core.history.unpage: saturation

Repeated blind reviews of the area `core.history.unpage` (2 files, 555 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: D39 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr scour report core.history.unpage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.3 |
|   2 | codex  |        9 |   3 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.32 |    $0.04 |     2.9 |
|   3 | codex  |       11 |   4 |       18 |  11 |   1 |       36.3 |   18.3 |    32.5% | $0.35 |    $0.05 |     3.0 |
|   4 | codex  |        8 |   6 |       24 |  14 |   4 |       42.4 |   18.4 |    29.4% | $0.46 |    $0.06 |     2.4 |
|   5 | codex  |        8 |   2 |       26 |  12 |   6 |       35.6 |    9.6 |    20.0% | $0.43 |    $0.07 |     2.8 |
|   6 | codex  |        6 |   2 |       28 |  14 |   4 |       48.4 |   20.4 |    23.3% | $0.40 |    $0.08 |     2.6 |
|   7 | codex  |        6 |   0 |       28 |  13 |   4 |       46.1 |   18.1 |    19.7% | $0.42 |    $0.09 |     2.4 |
|   8 | codex  |        7 |   2 |       30 |  15 |   3 |       62.8 |   32.8 |    21.2% | $0.42 |    $0.10 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         1 |        7 |          – |      – |        – |       – |
| all sources | Chao2     |         8 |       30 |        8.0 |   32.8 |    21.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                            | where                                              | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Frames from an unordered store can become unseekable                                                                              | src/engine/history/unpage.ts:151 (unpageTransport) |     1 |     3 | medium   |
| D2  | Records paged during prepare can disappear from the restored interval                                                             | src/engine/history/paging.ts:206 (prepare)         |     1 |     3 | medium   |
| D3  | A pending prepare can bring discarded history back after a cut                                                                    | src/engine/history/unpage.ts:117 (cut)             |     1 |     3 | medium   |
| D4  | Paging drops marks that match a combined name and tag query                                                                       | src/engine/history/paging.ts:194 (endMarks)        |     1 |     3 | medium   |
| D5  | A recent seek can discard the marks that displaced its valid anchor                                                               | src/engine/history/paging.ts:141 (pageTransport)   |     1 |     3 | medium   |
| D6  | A paged frame at the memory floor cannot be loaded by its time                                                                    | src/engine/history/paging.ts:205 (prepare)         |     1 |     3 | medium   |
| D7  | Paging an announcement freezes its time on later tape replays                                                                     | src/engine/history/paging.ts:151 (pageTransport)   |     1 |     1 | medium   |
| D8  | A failed store write permanently drops transport frames                                                                           | src/engine/history/paging.ts:134 (pageTransport)   |     1 |     1 | medium   |
| D9  | A seek before the retained store range mutates history before failing                                                             | src/engine/history/unpage.ts:25 (cover)            |     1 |     1 | medium   |
| D10 | A mark can be restored twice when it was paged again after prepare                                                                | src/engine/history/unpage.ts:153 (unpageTransport) |     1 |     1 | medium   |
| D11 | Frame preflight accepts impossible frame numbers and defers the error                                                             | src/engine/history/unpage.ts:102 (reachable)       |     1 |     2 | low      |
| D12 | Paging a frame's send count erases its rebuild marker                                                                             | src/engine/history/paging.ts:100 (pageOut)         |     2 |     1 | medium   |
| D13 | A time-based store can satisfy its load contract while omitting the paused frame requested by number                              | src/engine/history/unpage.ts:38 (coverFrame)       |     2 |     6 | medium   |
| D14 | Dropping and reprobing in one frame restores the new snapshot to the dropped record                                               | src/engine/history/unpage.ts:326 (lives)           |     2 |     6 | medium   |
| D15 | Mark listings omit paged announcements inside the requested time range.                                                           | src/engine/history/paging.ts:165 (pageTransport)   |     3 |     3 | medium   |
| D16 | A large eviction batch can throw after writing to the store.                                                                      | src/engine/history/paging.ts:117 (page)            |     3 |     1 | low      |
| D17 | Rewinding a released motion run can resurrect a collected object as a string subject.                                             | src/engine/history/unpage.ts:280 (unpageVoice)     |     3 |     1 | low      |
| D18 | Preparing NaN can make all subsequent history checks fail.                                                                        | src/engine/history/paging.ts:207 (prepare)         |     3 |     1 | low      |
| D19 | Records paged during prepare can disappear from the restored interval                                                             | src/engine/history/paging.ts:206 (prepare)         |     – |     0 | medium   |
| D20 | Paging drops marks that match a combined name and tag query                                                                       | src/engine/history/paging.ts:194 (endMarks)        |     – |     0 | medium   |
| D21 | A recent seek can discard the marks that displaced its valid anchor                                                               | src/engine/history/paging.ts:141 (pageTransport)   |     – |     0 | medium   |
| D22 | A paged frame at the memory floor cannot be loaded by its time                                                                    | src/engine/history/paging.ts:205 (prepare)         |     – |     0 | medium   |
| D23 | Paging an announcement freezes its time on later tape replays                                                                     | src/engine/history/paging.ts:151 (pageTransport)   |     – |     0 | medium   |
| D24 | A failed store write permanently drops transport frames                                                                           | src/engine/history/paging.ts:134 (pageTransport)   |     – |     0 | medium   |
| D25 | Paging a frame's send count erases its rebuild marker                                                                             | src/engine/history/paging.ts:100 (pageOut)         |     – |     0 | medium   |
| D26 | Mark listings omit paged announcements inside the requested time range.                                                           | src/engine/history/paging.ts:165 (pageTransport)   |     4 |     1 | medium   |
| D27 | A large eviction batch can throw after writing to the store.                                                                      | src/engine/history/paging.ts:117 (page)            |     – |     0 | low      |
| D28 | Preparing NaN can make all subsequent history checks fail.                                                                        | src/engine/history/paging.ts:207 (prepare)         |     – |     0 | low      |
| D29 | A historical motion read can keep a backdated set made after its frame                                                            | src/engine/history/then.ts:30 (sampleThen)         |     – |     0 | medium   |
| D30 | A historical motion read silently skips pending backdated changes                                                                 | src/engine/history/then.ts:44 (sampleThen)         |     – |     0 | medium   |
| D31 | An in-flight prepare can restore records from a discarded future                                                                  | src/engine/history/paging.ts:204 (prepare)         |     – |     0 | medium   |
| D32 | Paging control history loses the control version shown by an archived frame.                                                      | src/engine/history/paging.ts:101 (pageOut)         |     6 |     1 | medium   |
| D33 | Restoring kept values can consume an in-memory store's saved copy                                                                 | src/engine/history/pack.ts:82 (unpackHeld)         |     – |     0 | medium   |
| D34 | A backdated future motion change can become the starting state of an earlier projection                                           | src/engine/history/then.ts:30 (sampleThen)         |     – |     0 | medium   |
| D35 | Packing a subject's leaving drops the band transitions needed before it left                                                      | src/engine/history/pack.ts:35 (packHeld)           |     – |     0 | medium   |
| D36 | Historical motion projection can cache initial runs for every requested ID.                                                       | src/engine/history/then.ts:25 (sampleThen)         |     – |     0 | medium   |
| D37 | Historical motion sampling drops untimed changes already made by the cut.                                                         | src/engine/history/then.ts:36 (sampleThen)         |     – |     0 | medium   |
| D38 | A state serializer that returns undefined loses its state on restore.                                                             | src/engine/history/pack.ts:69 (unpackHeld)         |     – |     0 | medium   |
| D39 | Paging several lives of one subject in the same frame overwrites the earlier lives with the later one                             | src/engine/history/paging.ts:138 (pageOut)         |     4 |     5 | medium   |
| D40 | Restoring motion read markers loses subjects that share the first retained frame                                                  | src/engine/history/unpage.ts:316 (unpageVoice)     |     4 |     1 | medium   |
| D41 | Subject keys for collected objects stay in memory for the whole life of a mix                                                     | src/engine/history/paging.ts:82 (Keys)             |     4 |     5 | medium   |
| D42 | A rebased clock loses one half of its hold when both halves are paged                                                             | src/engine/history/paging.ts:242 (pageTransport)   |     4 |     3 | medium   |
| D43 | Announced marks kept for recent frames never expire once announcements stop                                                       | src/engine/history/paging.ts:212 (pageTransport)   |     4 |     2 | low      |
| D44 | Restoring a paged mark shares the store's archived timestamp, so a later seek mutates the stored copy                             | src/engine/history/unpage.ts:182 (unpageTransport) |     5 |     2 | medium   |
| D45 | A numbered history request that was never prepared throws the wrong error type                                                    | src/engine/history/unpage.ts:110 (preparedFrame)   |     5 |     1 | low      |
| D46 | An older preparation that cannot cover the request is still picked and blocks a later preparation that could serve the paged read | src/engine/history/unpage.ts:72 (covering)         |     6 |     1 | medium   |
| D47 | A failed unpack consumes the preparation and leaves history partially restored                                                    | src/engine/history/unpage.ts:28 (restore)          |     8 |     1 | medium   |
| D48 | A seek silently cancels a pending preparation of older history that the seek does not discard                                     | src/engine/history/paging.ts:263 (prepare)         |     8 |     1 | medium   |
| D49 | Restoring a collected object subject creates state for a primitive subject                                                        | src/engine/history/paging.ts:83 (Keys.subject)     |     – |     0 | medium   |
| D50 | A store load can omit the exact paused frame requested                                                                            | src/engine/history/paging.ts:228 (prepare)         |     – |     0 | medium   |
| D51 | A later tween change makes past projections recompute an already-recorded duration                                                | src/engine/history/then.ts:19 (sampleThen)         |     – |     0 | medium   |
| D52 | Paging two departures of one subject in the same frame loses the original life                                                    | src/engine/history/paging.ts:91 (pageOut)          |     – |     0 | medium   |
| D53 | A seek during an async prepare makes it resolve without preparing the requested time                                              | src/engine/history/paging.ts:229 (prepare)         |     – |     0 | medium   |
| D54 | A valid keyOf callback cannot page boolean subjects                                                                               | src/engine/history/paging.ts:68 (Keys.key)         |     – |     0 | low      |
| D55 | A historical motion read shows a sleeping change in frames before the change woke                                                 | src/engine/history/then.ts:16 (sampleThen)         |     – |     0 | medium   |
