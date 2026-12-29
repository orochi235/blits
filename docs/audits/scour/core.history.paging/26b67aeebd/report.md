# core.history.paging: saturation

Repeated blind reviews of the area `core.history.paging` (5 files, 519 lines) at the frozen commit
`26b67aeebd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.26. `skulkr ledger report core.history.paging` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        5 |   5 |   0 |          – |      – |        – | $0.42 |    $0.08 |     4.4 |
|   2 | codex  |        7 |   4 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.26 |    $0.08 |     2.2 |
|   3 | codex  |        5 |   2 |       11 |   6 |   4 |       14.0 |    3.0 |    21.2% | $0.37 |    $0.10 |     3.2 |
|   4 | codex  |        4 |   4 |       15 |  10 |   4 |       24.4 |    9.4 |    37.6% | $0.36 |    $0.09 |     2.2 |
|   5 | codex  |        5 |   2 |       17 |  10 |   6 |       23.7 |    6.7 |    30.8% | $0.36 |    $0.10 |     2.6 |
|   6 | codex  |        3 |   2 |       19 |  12 |   5 |       31.0 |   12.0 |    36.7% | $0.37 |    $0.11 |     2.7 |
|   7 | codex  |        3 |   2 |       21 |  14 |   5 |       37.8 |   16.8 |    40.4% | $0.42 |    $0.12 |     3.0 |
|   8 | codex  |        4 |   2 |       23 |  16 |   4 |       51.0 |   28.0 |    42.7% | $0.37 |    $0.13 |     2.5 |
|   9 | codex  |        2 |   2 |       25 |  18 |   4 |       61.0 |   36.0 |    46.1% | $0.59 |    $0.14 |     4.3 |
|  10 | codex  |        5 |   4 |       28 |  21 |   3 |       94.2 |   66.2 |    49.6% | $0.61 |    $0.15 |     4.4 |
|  11 | codex  |        2 |   2 |       30 |  23 |   3 |      110.2 |   80.2 |    52.1% | $0.37 |    $0.15 |     3.0 |
|  12 | codex  |        5 |   2 |       32 |  23 |   5 |       80.5 |   48.5 |    47.1% | $0.44 |    $0.15 |     3.4 |
|  13 | codex  |        3 |   1 |       33 |  23 |   5 |       81.8 |   48.8 |    44.4% | $0.52 |    $0.17 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        5 |        5.7 |    0.7 |    11.1% |       – |
| all sources | Chao2     |        21 |       53 |       13.0 |   64.8 |    33.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                            | where                                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Records paged during prepare can disappear from the restored interval                                                             | src/engine/history/paging.ts:206 (prepare)                |     – |     0 | medium   |
| D2  | Paging drops marks that match a combined name and tag query                                                                       | src/engine/history/paging.ts:194 (endMarks)               |     – |     0 | medium   |
| D3  | A recent seek can discard the marks that displaced its valid anchor                                                               | src/engine/history/paging.ts:141 (pageTransport)          |     – |     0 | medium   |
| D4  | A paged frame at the memory floor cannot be loaded by its time                                                                    | src/engine/history/paging.ts:205 (prepare)                |     – |     0 | medium   |
| D5  | Paging an announcement freezes its time on later tape replays                                                                     | src/engine/history/paging.ts:151 (pageTransport)          |     – |     0 | medium   |
| D6  | A failed store write permanently drops transport frames                                                                           | src/engine/history/paging.ts:134 (pageTransport)          |     – |     0 | medium   |
| D7  | Paging a frame's send count erases its rebuild marker                                                                             | src/engine/history/paging.ts:100 (pageOut)                |     – |     0 | medium   |
| D8  | Mark listings omit paged announcements inside the requested time range.                                                           | src/engine/history/paging.ts:165 (pageTransport)          |     – |     0 | medium   |
| D9  | A large eviction batch can throw after writing to the store.                                                                      | src/engine/history/paging.ts:117 (page)                   |     – |     0 | low      |
| D10 | Preparing NaN can make all subsequent history checks fail.                                                                        | src/engine/history/paging.ts:207 (prepare)                |     – |     0 | low      |
| D11 | A historical motion read can keep a backdated set made after its frame                                                            | src/engine/history/then.ts:30 (sampleThen)                |     – |     0 | medium   |
| D12 | A historical motion read silently skips pending backdated changes                                                                 | src/engine/history/then.ts:44 (sampleThen)                |     – |     0 | medium   |
| D13 | An in-flight prepare can restore records from a discarded future                                                                  | src/engine/history/paging.ts:204 (prepare)                |     – |     0 | medium   |
| D14 | Paging control history loses the control version shown by an archived frame.                                                      | src/engine/history/paging.ts:101 (pageOut)                |     – |     0 | medium   |
| D15 | Restoring kept values can consume an in-memory store's saved copy                                                                 | src/engine/history/pack.ts:82 (unpackHeld)                |     – |     0 | medium   |
| D16 | A backdated future motion change can become the starting state of an earlier projection                                           | src/engine/history/then.ts:30 (sampleThen)                |     – |     0 | medium   |
| D17 | Packing a subject's leaving drops the band transitions needed before it left                                                      | src/engine/history/pack.ts:35 (packHeld)                  |     – |     0 | medium   |
| D18 | Historical motion projection can cache initial runs for every requested ID.                                                       | src/engine/history/then.ts:25 (sampleThen)                |     – |     0 | medium   |
| D19 | Historical motion sampling drops untimed changes already made by the cut.                                                         | src/engine/history/then.ts:36 (sampleThen)                |     – |     0 | medium   |
| D20 | A state serializer that returns undefined loses its state on restore.                                                             | src/engine/history/pack.ts:69 (unpackHeld)                |     – |     0 | medium   |
| D21 | Paging several lives of one subject in the same frame overwrites the earlier lives with the later one                             | src/engine/history/paging.ts:138 (pageOut)                |     – |     0 | medium   |
| D22 | Subject keys for collected objects stay in memory for the whole life of a mix                                                     | src/engine/history/paging.ts:82 (Keys)                    |     – |     0 | medium   |
| D23 | A rebased clock loses one half of its hold when both halves are paged                                                             | src/engine/history/paging.ts:242 (pageTransport)          |     – |     0 | medium   |
| D24 | Announced marks kept for recent frames never expire once announcements stop                                                       | src/engine/history/paging.ts:212 (pageTransport)          |     – |     0 | low      |
| D25 | A seek silently cancels a pending preparation of older history that the seek does not discard                                     | src/engine/history/paging.ts:263 (prepare)                |     – |     0 | medium   |
| D26 | Restoring a collected object subject creates state for a primitive subject                                                        | src/engine/history/paging.ts:83 (Keys.subject)            |     – |     0 | medium   |
| D27 | A store load can omit the exact paused frame requested                                                                            | src/engine/history/paging.ts:228 (prepare)                |     – |     0 | medium   |
| D28 | A later tween change makes past projections recompute an already-recorded duration                                                | src/engine/history/then.ts:19 (sampleThen)                |     – |     0 | medium   |
| D29 | Paging two departures of one subject in the same frame loses the original life                                                    | src/engine/history/paging.ts:91 (pageOut)                 |     – |     0 | medium   |
| D30 | A seek during an async prepare makes it resolve without preparing the requested time                                              | src/engine/history/paging.ts:229 (prepare)                |     – |     0 | medium   |
| D31 | A valid keyOf callback cannot page boolean subjects                                                                               | src/engine/history/paging.ts:68 (Keys.key)                |     – |     0 | low      |
| D32 | A historical motion read shows a sleeping change in frames before the change woke                                                 | src/engine/history/then.ts:16 (sampleThen)                |     – |     0 | medium   |
| D33 | Scoped touches keep allocating history frames after rendering stops probing.                                                      | src/engine/history/host-touches.ts:28 (touchHost)         |     1 |     3 | medium   |
| D34 | Paged history retains keyed primitive subjects after the host discards its history.                                               | src/engine/history/page-records.ts:56 (Keys.key)          |     1 |     3 | medium   |
| D35 | Compacting named-score announcements makes them disappear from mix-local mark queries.                                            | src/engine/history/paged-marks.ts:31 (endMarks)           |     1 |     2 | medium   |
| D36 | Cutting history can leave a mark gap for announcements removed by the cut.                                                        | src/engine/history/paging.ts:210 (pageTransport)          |     1 |     2 | medium   |
| D37 | Paused frames can disappear before the pager processes them.                                                                      | src/engine/history/paging.ts:169 (pageTransport)          |     1 |     2 | high     |
| D38 | Scoped host snapshots accumulate during a long pause despite active probing.                                                      | src/engine/history/host-touches.ts:55 (pruneHostTouches)  |     1 |     2 | medium   |
| D39 | An unread preparation held across a pause accumulates newly archived marks.                                                       | src/engine/history/paging.ts:146 (page)                   |     2 |     1 | medium   |
| D40 | Stamped announcements share mutable objects with their archive records.                                                           | src/engine/history/paging.ts:196 (pageTransport)          |     2 |     1 | medium   |
| D41 | Replayed touch frames cannot page a replacement snapshot.                                                                         | src/engine/history/host-touches.ts:75 (restoreHostTouch)  |     2 |     1 | medium   |
| D42 | A second touch in one frame erases the host value used by the first step.                                                         | src/engine/history/host-touches.ts:46 (recordHostTouch)   |     2 |     1 | medium   |
| D43 | Scoped host records lose their object identity when collection precedes paging.                                                   | src/engine/history/host-touches.ts:58 (pruneHostTouches)  |     3 |     1 | medium   |
| D44 | Paging announcements can make an ordinary sync throw from a live booker.                                                          | src/engine/history/paging.ts:205 (pageTransport)          |     3 |     1 | high     |
| D45 | Frames from an unordered store can become unseekable                                                                              | src/engine/history/unpage.ts:151 (unpageTransport)        |     – |     0 | medium   |
| D46 | A pending prepare can bring discarded history back after a cut                                                                    | src/engine/history/unpage.ts:117 (cut)                    |     – |     0 | medium   |
| D47 | A seek before the retained store range mutates history before failing                                                             | src/engine/history/unpage.ts:25 (cover)                   |     – |     0 | medium   |
| D48 | A mark can be restored twice when it was paged again after prepare                                                                | src/engine/history/unpage.ts:153 (unpageTransport)        |     – |     0 | medium   |
| D49 | Frame preflight accepts impossible frame numbers and defers the error                                                             | src/engine/history/unpage.ts:102 (reachable)              |     – |     0 | low      |
| D50 | A time-based store can satisfy its load contract while omitting the paused frame requested by number                              | src/engine/history/unpage.ts:38 (coverFrame)              |     – |     0 | medium   |
| D51 | Dropping and reprobing in one frame restores the new snapshot to the dropped record                                               | src/engine/history/unpage.ts:326 (lives)                  |     – |     0 | medium   |
| D52 | Rewinding a released motion run can resurrect a collected object as a string subject.                                             | src/engine/history/unpage.ts:280 (unpageVoice)            |     – |     0 | low      |
| D53 | Restoring motion read markers loses subjects that share the first retained frame                                                  | src/engine/history/unpage.ts:316 (unpageVoice)            |     – |     0 | medium   |
| D54 | Restoring a paged mark shares the store's archived timestamp, so a later seek mutates the stored copy                             | src/engine/history/unpage.ts:182 (unpageTransport)        |     – |     0 | medium   |
| D55 | A numbered history request that was never prepared throws the wrong error type                                                    | src/engine/history/unpage.ts:110 (preparedFrame)          |     – |     0 | low      |
| D56 | An older preparation that cannot cover the request is still picked and blocks a later preparation that could serve the paged read | src/engine/history/unpage.ts:72 (covering)                |     – |     0 | medium   |
| D57 | A failed unpack consumes the preparation and leaves history partially restored                                                    | src/engine/history/unpage.ts:28 (restore)                 |     – |     0 | medium   |
| D58 | Mark queries can still throw HistoryMiss after all archived announcements are restored.                                           | src/engine/history/unpage.ts:25 (restore)                 |     – |     0 | medium   |
| D59 | A compact history load can lose the rebuild marker that suppresses duplicate sends.                                               | src/engine/history/unpage-voice.ts:192 (unlog)            |     – |     0 | medium   |
| D60 | Scoped touches keep allocating history frames after rendering stops probing.                                                      | src/engine/history/host-touches.ts:28 (touchHost)         |     – |     0 | medium   |
| D61 | Scoped host snapshots accumulate during a long pause despite active probing.                                                      | src/engine/history/host-touches.ts:55 (pruneHostTouches)  |     – |     0 | medium   |
| D62 | Replayed touch frames cannot page a replacement snapshot.                                                                         | src/engine/history/host-touches.ts:75 (restoreHostTouch)  |     – |     0 | medium   |
| D63 | A second touch in one frame erases the host value used by the first step.                                                         | src/engine/history/host-touches.ts:46 (recordHostTouch)   |     – |     0 | medium   |
| D64 | Scoped host records lose their object identity when collection precedes paging.                                                   | src/engine/history/host-touches.ts:58 (pruneHostTouches)  |     – |     0 | medium   |
| D65 | Retrying a failed leaving pack loses earlier lives' archived send counts.                                                         | src/engine/history/sent-pages.ts:48 (pageSent)            |     – |     0 | medium   |
| D66 | Paging drops the middle announcement that a pending voice can still resolve as next                                               | src/engine/history/paged-marks.ts:20 (endMarks)           |     4 |     1 | medium   |
| D67 | An unread preparation can survive indefinitely after its host-time expiry                                                         | src/engine/history/paging.ts:150 (page)                   |     4 |     3 | medium   |
| D68 | Disjoint archived mark timestamps create false history misses between them                                                        | src/engine/history/paging.ts:234 (pageTransport)          |     4 |     5 | low      |
| D69 | A mix-wide touch erases scoped host values already used in that frame                                                             | src/engine/history/host-touches.ts:25 (touchHost)         |     4 |     1 | medium   |
| D70 | Archived scheduled marks keep clock changes made later, so historical projections show them at the wrong time                     | src/engine/history/paging.ts:214 (pageTransport)          |     5 |     1 | medium   |
| D71 | A store-backed transport with no attached mixes loses its announcements when they are paged                                       | src/engine/history/paging.ts:196 (pageTransport)          |     5 |     1 | medium   |
| D72 | A transient subject-key failure permanently skips a scoped host snapshot in the archive                                           | src/engine/history/host-touches.ts:49 (recordHostTouch)   |     6 |     1 | medium   |
| D73 | A newly announced past mark gets permanently timed by a newer clock when it is paged                                              | src/engine/history/paging.ts:191 (pageTransport)          |     6 |     1 | medium   |
| D74 | Host history drops changes to a buffer's resize capacity                                                                          | src/engine/history/host-equal.ts:33 (equal)               |     7 |     1 | low      |
| D75 | Unchanged shared buffers make fixed-step history look uncertain                                                                   | src/engine/history/host-equal.ts:33 (equal)               |     7 |     1 | low      |
| D76 | Equal Error-valued host fields compare as different, so a fixed-step projection reports uncertainty                               | src/engine/history/host-equal.ts:39 (equal)               |     8 |     1 | low      |
| D77 | A scoped touch made after a global touch can lose its historical host snapshot                                                    | src/engine/history/host-touches.ts:25 (touchHost)         |     8 |     1 | medium   |
| D78 | Historical projection recomputes the bounds of an already committed glide.                                                        | src/engine/history/then.ts:34 (sampleThen)                |     – |     0 | medium   |
| D79 | A historical motion read can keep a backdated set made after its frame                                                            | src/engine/history/then.ts:30 (sampleThen)                |     – |     0 | medium   |
| D80 | A historical motion read silently skips pending backdated changes                                                                 | src/engine/history/then.ts:44 (sampleThen)                |     – |     0 | medium   |
| D81 | A backdated future motion change can become the starting state of an earlier projection                                           | src/engine/history/then.ts:30 (sampleThen)                |     – |     0 | medium   |
| D82 | Historical motion projection can cache initial runs for every requested ID.                                                       | src/engine/history/then.ts:25 (sampleThen)                |     – |     0 | medium   |
| D83 | Historical motion sampling drops untimed changes already made by the cut.                                                         | src/engine/history/then.ts:36 (sampleThen)                |     – |     0 | medium   |
| D84 | A later tween change makes past projections recompute an already-recorded duration                                                | src/engine/history/then.ts:19 (sampleThen)                |     – |     0 | medium   |
| D85 | A historical motion read shows a sleeping change in frames before the change woke                                                 | src/engine/history/then.ts:16 (sampleThen)                |     – |     0 | medium   |
| D86 | Paging can freeze a future announcement at an elapsed time the clock has never reached                                            | src/engine/history/paging.ts:209 (pageTransport)          |     9 |     1 | medium   |
| D87 | The first scoped probe of a frame can overwrite the host baseline for other subjects                                              | src/engine/history/host-touches.ts:61 (recordHostTouch)   |     9 |     1 | medium   |
| D88 | Compacting announcements keeps an unbounded in-memory copy of their index                                                         | src/engine/history/paging.ts:180 (noteGone)               |    10 |     2 | medium   |
| D89 | Paging can discard the next beat a waiting voice can actually hear                                                                | src/engine/history/paging.ts:229 (pageTransport)          |    10 |     1 | medium   |
| D90 | An unchanged ImageData input looks like a host change on each snapshot                                                            | src/engine/history/host-equal.ts:64 (equal)               |    10 |     1 | low      |
| D91 | Preparing with a minimal store can hide scoped host changes between checkpoints                                                   | src/engine/history/paging.ts:315 (prepare)                |    10 |     1 | medium   |
| D92 | An unlimited-late booker keeps scanned announcements resident in memory indefinitely                                              | src/engine/history/paging.ts:271 (pageTransport)          |    11 |     3 | medium   |
| D93 | Scoped host fields are evicted while projections still use their frame                                                            | src/engine/history/host-touches.ts:121 (pruneHostTouches) |    11 |     2 | medium   |
| D94 | A mix-wide touch leaves an unread older scoped touch in force                                                                     | src/engine/history/host-touches.ts:70 (recordHostTouch)   |    12 |     2 | medium   |
| D95 | Preparing a numbered frame can omit scoped reads that share the checkpoint time                                                   | src/engine/history/paging.ts:445 (scopedHistoryFrom)      |    12 |     1 | medium   |
| D96 | Paging can discard the next beat of a mix whose grid samples behind its transport                                                 | src/engine/history/paging.ts:277 (pageTransport)          |    13 |     1 | medium   |
