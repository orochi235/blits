# core.history.paging: saturation

Repeated blind reviews of the area `core.history.paging` (4 files, 519 lines) at the frozen commit
`26b67aeebd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.history.paging` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.42 |    $0.07 |     4.4 |
|   2 | codex  |        7 |   4 |       10 |   7 |   3 |       14.1 |    4.1 |    29.0% | $0.26 |    $0.07 |     2.2 |
|   3 | codex  |        5 |   2 |       12 |   7 |   4 |       16.1 |    4.1 |    24.7% | $0.37 |    $0.09 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        11 |       19 |       28.1 |    9.1 |    25.3% |       – |
| all sources | Chao2     |        11 |       19 |        3.0 |    9.1 |    25.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                                    | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Records paged during prepare can disappear from the restored interval                                 | src/engine/history/paging.ts:206 (prepare)               |     – |     0 | medium   |
| D2  | Paging drops marks that match a combined name and tag query                                           | src/engine/history/paging.ts:194 (endMarks)              |     – |     0 | medium   |
| D3  | A recent seek can discard the marks that displaced its valid anchor                                   | src/engine/history/paging.ts:141 (pageTransport)         |     – |     0 | medium   |
| D4  | A paged frame at the memory floor cannot be loaded by its time                                        | src/engine/history/paging.ts:205 (prepare)               |     – |     0 | medium   |
| D5  | Paging an announcement freezes its time on later tape replays                                         | src/engine/history/paging.ts:151 (pageTransport)         |     – |     0 | medium   |
| D6  | A failed store write permanently drops transport frames                                               | src/engine/history/paging.ts:134 (pageTransport)         |     – |     0 | medium   |
| D7  | Paging a frame's send count erases its rebuild marker                                                 | src/engine/history/paging.ts:100 (pageOut)               |     – |     0 | medium   |
| D8  | Mark listings omit paged announcements inside the requested time range.                               | src/engine/history/paging.ts:165 (pageTransport)         |     – |     0 | medium   |
| D9  | A large eviction batch can throw after writing to the store.                                          | src/engine/history/paging.ts:117 (page)                  |     – |     0 | low      |
| D10 | Preparing NaN can make all subsequent history checks fail.                                            | src/engine/history/paging.ts:207 (prepare)               |     – |     0 | low      |
| D11 | A historical motion read can keep a backdated set made after its frame                                | src/engine/history/then.ts:30 (sampleThen)               |     – |     0 | medium   |
| D12 | A historical motion read silently skips pending backdated changes                                     | src/engine/history/then.ts:44 (sampleThen)               |     – |     0 | medium   |
| D13 | An in-flight prepare can restore records from a discarded future                                      | src/engine/history/paging.ts:204 (prepare)               |     – |     0 | medium   |
| D14 | Paging control history loses the control version shown by an archived frame.                          | src/engine/history/paging.ts:101 (pageOut)               |     – |     0 | medium   |
| D15 | Restoring kept values can consume an in-memory store's saved copy                                     | src/engine/history/pack.ts:82 (unpackHeld)               |     – |     0 | medium   |
| D16 | A backdated future motion change can become the starting state of an earlier projection               | src/engine/history/then.ts:30 (sampleThen)               |     – |     0 | medium   |
| D17 | Packing a subject's leaving drops the band transitions needed before it left                          | src/engine/history/pack.ts:35 (packHeld)                 |     – |     0 | medium   |
| D18 | Historical motion projection can cache initial runs for every requested ID.                           | src/engine/history/then.ts:25 (sampleThen)               |     – |     0 | medium   |
| D19 | Historical motion sampling drops untimed changes already made by the cut.                             | src/engine/history/then.ts:36 (sampleThen)               |     – |     0 | medium   |
| D20 | A state serializer that returns undefined loses its state on restore.                                 | src/engine/history/pack.ts:69 (unpackHeld)               |     – |     0 | medium   |
| D21 | Paging several lives of one subject in the same frame overwrites the earlier lives with the later one | src/engine/history/paging.ts:138 (pageOut)               |     – |     0 | medium   |
| D22 | Subject keys for collected objects stay in memory for the whole life of a mix                         | src/engine/history/paging.ts:82 (Keys)                   |     – |     0 | medium   |
| D23 | A rebased clock loses one half of its hold when both halves are paged                                 | src/engine/history/paging.ts:242 (pageTransport)         |     – |     0 | medium   |
| D24 | Announced marks kept for recent frames never expire once announcements stop                           | src/engine/history/paging.ts:212 (pageTransport)         |     – |     0 | low      |
| D25 | A seek silently cancels a pending preparation of older history that the seek does not discard         | src/engine/history/paging.ts:263 (prepare)               |     – |     0 | medium   |
| D26 | Restoring a collected object subject creates state for a primitive subject                            | src/engine/history/paging.ts:83 (Keys.subject)           |     – |     0 | medium   |
| D27 | A store load can omit the exact paused frame requested                                                | src/engine/history/paging.ts:228 (prepare)               |     – |     0 | medium   |
| D28 | A later tween change makes past projections recompute an already-recorded duration                    | src/engine/history/then.ts:19 (sampleThen)               |     – |     0 | medium   |
| D29 | Paging two departures of one subject in the same frame loses the original life                        | src/engine/history/paging.ts:91 (pageOut)                |     – |     0 | medium   |
| D30 | A seek during an async prepare makes it resolve without preparing the requested time                  | src/engine/history/paging.ts:229 (prepare)               |     – |     0 | medium   |
| D31 | A valid keyOf callback cannot page boolean subjects                                                   | src/engine/history/paging.ts:68 (Keys.key)               |     – |     0 | low      |
| D32 | A historical motion read shows a sleeping change in frames before the change woke                     | src/engine/history/then.ts:16 (sampleThen)               |     – |     0 | medium   |
| D33 | Scoped touches keep allocating history frames after rendering stops probing.                          | src/engine/history/host-touches.ts:28 (touchHost)        |     1 |     2 | medium   |
| D34 | Paged history retains keyed primitive subjects after the host discards its history.                   | src/engine/history/page-records.ts:56 (Keys.key)         |     1 |     3 | medium   |
| D35 | Compacting named-score announcements makes them disappear from mix-local mark queries.                | src/engine/history/paged-marks.ts:31 (endMarks)          |     1 |     2 | medium   |
| D36 | Cutting history can leave a mark gap for announcements removed by the cut.                            | src/engine/history/paging.ts:210 (pageTransport)         |     1 |     2 | medium   |
| D37 | Paused frames can disappear before the pager processes them.                                          | src/engine/history/paging.ts:169 (pageTransport)         |     1 |     1 | high     |
| D38 | Scoped host snapshots accumulate during a long pause despite active probing.                          | src/engine/history/host-touches.ts:55 (pruneHostTouches) |     1 |     2 | medium   |
| D39 | An unread preparation held across a pause accumulates newly archived marks.                           | src/engine/history/paging.ts:146 (page)                  |     2 |     1 | medium   |
| D40 | Stamped announcements share mutable objects with their archive records.                               | src/engine/history/paging.ts:196 (pageTransport)         |     2 |     1 | medium   |
| D41 | Replayed touch frames cannot page a replacement snapshot.                                             | src/engine/history/host-touches.ts:75 (restoreHostTouch) |     2 |     1 | medium   |
| D42 | A second touch in one frame erases the host value used by the first step.                             | src/engine/history/host-touches.ts:46 (recordHostTouch)  |     2 |     1 | medium   |
| D43 | Scoped host records lose their object identity when collection precedes paging.                       | src/engine/history/host-touches.ts:58 (pruneHostTouches) |     3 |     1 | medium   |
| D44 | Paging announcements can make an ordinary sync throw from a live booker.                              | src/engine/history/paging.ts:205 (pageTransport)         |     3 |     1 | high     |
