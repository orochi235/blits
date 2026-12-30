# core.history.seek.restored: saturation

Repeated blind reviews of the area `core.history.seek.restored` (5 files, 843 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.37. `skulkr ledger report core.history.seek.restored` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.2 |
|   2 | codex  |       11 |   2 |       13 |   4 |   9 |       13.4 |    0.4 |     3.3% | $0.24 |    $0.04 |     2.2 |
|   3 | codex  |       12 |   2 |       15 |   4 |   4 |       16.3 |    1.3 |     6.1% | $0.21 |    $0.05 |     2.1 |
|   4 | codex  |        5 |   3 |       18 |   7 |   3 |       24.1 |    6.1 |    14.7% | $0.56 |    $0.07 |     3.0 |
|   5 | codex  |        7 |   5 |       23 |  11 |   4 |       35.1 |   12.1 |    21.6% | $0.62 |    $0.08 |     3.8 |
|   6 | codex  |        2 |   2 |       25 |  13 |   4 |       42.6 |   17.6 |    25.7% | $0.22 |    $0.08 |     1.4 |
|   7 | codex  |        1 |   1 |       26 |  14 |   4 |       47.0 |   21.0 |    27.8% | $0.23 |    $0.09 |     1.3 |
|   8 | codex  |        2 |   0 |       26 |  12 |   6 |       36.5 |   10.5 |    21.9% | $0.28 |    $0.10 |     1.7 |
|   9 | codex  |        2 |   0 |       26 |  12 |   4 |       42.0 |   16.0 |    22.2% | $0.29 |    $0.11 |     1.9 |
|  10 | codex  |        3 |   3 |       29 |  15 |   4 |       54.3 |   25.3 |    26.7% | $0.35 |    $0.11 |     2.2 |
|  11 | codex  |        3 |   1 |       30 |  14 |   6 |       44.8 |   14.8 |    23.0% | $0.27 |    $0.12 |     1.4 |
|  12 | codex  |        3 |   1 |       31 |  14 |   6 |       46.0 |   15.0 |    22.0% | $0.40 |    $0.13 |     2.3 |
|  13 | codex  |        5 |   0 |       31 |  12 |   6 |       42.1 |   11.1 |    17.3% | $0.38 |    $0.14 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        13 |       31 |       13.0 |   11.1 |    17.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                           | where                                                                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A live voice retains the first rewind's discarded subject records indefinitely                                                                                   | src/engine/history/seek/restored.ts:133 (Restored.back)                                                        |     1 |     3 | medium   |
| D2  | Dropped value keys remain in restored voices indefinitely                                                                                                        | src/engine/history/seek/restored.ts:240 (Restored.delete)                                                      |     1 |     3 | medium   |
| D3  | Historical place lookups lose a dropped NaN subject                                                                                                              | src/engine/history/seek/places.ts:224 (Places.viewWith)                                                        |     1 |     3 | low      |
| D4  | A projected drop leaves NaN visible to place lookups                                                                                                             | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     1 |     2 | low      |
| D5  | A drop before the first sync blocks pruning of all later parked indices                                                                                          | src/engine/history/seek/places.ts:179 (Places.prune)                                                           |     1 |     2 | medium   |
| D6  | A second rewind at the same mix time moves an older lazy restoration forward in frame order                                                                      | src/engine/history/seek/restored.ts:143 (Restored.back)                                                        |     1 |     3 | medium   |
| D7  | A paging error corrupts the index of remaining leavings                                                                                                          | src/engine/history/seek/leavings.ts:39 (Leavings.expire)                                                       |     1 |     3 | medium   |
| D8  | Many replayed drops can overflow the stack when a projection reads a surviving subject                                                                           | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     1 |     1 | medium   |
| D9  | Deleting a key at a later stop fabricates values for unread stops in between                                                                                     | src/engine/history/seek/store.ts:189 (Along.delete)                                                            |     1 |     3 | medium   |
| D10 | Replotting live objects accumulates finalization registrations                                                                                                   | src/engine/history/seek/places.ts:69 (Places.set)                                                              |     1 |     3 | medium   |
| D11 | A fade after a frame's read is treated as already complete in that frame                                                                                         | src/engine/history/seek/leavings.ts:60 (Leavings.at)                                                           |     1 |     2 | medium   |
| D12 | Parked object subjects remain past the seek window when membership stops changing.                                                                               | src/engine/history/seek/places.ts:167 (Places.drop)                                                            |     2 |     3 | medium   |
| D13 | Seeking between a subject's drop and later re-placement returns its future index.                                                                                | src/engine/history/seek/places.ts:195 (Places.back)                                                            |     2 |     1 | medium   |
| D14 | A throwing target callback can leave an unrestored record marked current.                                                                                        | src/engine/history/seek/restored.ts:200 (Restored.from)                                                        |     3 |     1 | medium   |
| D15 | Voice leavings outlive the history window when no more subjects leave.                                                                                           | src/engine/history/seek/leavings.ts:15 (Leavings)                                                              |     3 |     1 | medium   |
| D16 | Reusing a freed index that lies past the plotted list leaves that subject without a position                                                                     | src/engine/history/seek/places.ts:107 (Places.place)                                                           |     4 |     2 | medium   |
| D17 | A seek reuses a target rejection recorded after the sought frame                                                                                                 | src/engine/history/seek/leavings.ts:64 (Leavings.at)                                                           |     4 |     1 | medium   |
| D18 | A cue created after a booker's probe is counted in the frame that probe already read                                                                             | src/engine/history/seek/cut.ts:15 (beforeRead)                                                                 |     4 |     1 | medium   |
| D19 | A later fade overwrites an earlier real target rejection, so historical reads before the fade lose the rejection                                                 | src/engine/history/seek/leavings.ts:65 (Leavings.at)                                                           |     5 |     1 | medium   |
| D20 | While the clock is paused, drops and leavings keep piling up because pruning keys on mix time even though the tape is shedding the frames that could rewind them | src/engine/history/seek/places.ts:190 (Places.prune), src/engine/history/seek/leavings.ts:41 (Leavings.expire) |     5 |     3 | medium   |
| D21 | Paging departures that share a frame drops the subject's earlier incarnation                                                                                     | src/engine/history/seek/leavings.ts:43 (Leavings.expire)                                                       |     5 |     1 | medium   |
| D22 | A second projected drop brings the record back with its state from the first drop                                                                                | src/engine/history/seek/store.ts:192 (Along.delete)                                                            |     5 |     1 | medium   |
| D23 | Without a tape, a historical projection loses a dropped subject's spatial index                                                                                  | src/engine/history/seek/places.ts:221 (Places.backTo)                                                          |     5 |     1 | medium   |
| D24 | Seeking across a rejoin can restore a record from the rejoined life while the subject was still faded out                                                        | src/engine/history/seek/restored.ts:200 (Restored.from)                                                        |     6 |     3 | medium   |
| D25 | Paused-frame expiry skips the supplied outgoing callback                                                                                                         | src/engine/history/seek/leavings.ts:75 (Leavings.expire)                                                       |     6 |     1 | low      |
| D26 | Rewinding drops retains discarded string subjects beyond the history window                                                                                      | src/engine/history/seek/restored.ts:129 (Restored.back)                                                        |     7 |     3 | medium   |
| D27 | A second rewind can keep a target rejection from a future frame for object subjects                                                                              | src/engine/history/seek/restored.ts:196 (Restored.sort)                                                        |    10 |     3 | medium   |
| D28 | Reading or dropping a restored string subject leaves its old state pinned until another rewind                                                                   | src/engine/history/seek/restored.ts:276 (Restored.from)                                                        |    10 |     4 | medium   |
| D29 | Aging out paused frames erases subject state needed by an earlier retained frame                                                                                 | src/engine/history/seek/leavings.ts:77 (Leavings.expire)                                                       |    10 |     2 | high     |
| D30 | A second rewind leaves future records of object subjects outside history expiry, so they are retained past the window                                            | src/engine/history/seek/restored.ts:196 (Restored.sort)                                                        |    11 |     2 | medium   |
| D31 | A grid change can leave expired records behind newer entries in the expiry queue, so they are not expired on time                                                | src/engine/history/seek/leavings.ts:39 (timedTo)                                                               |    12 |     1 | medium   |
| D32 | Deleting a key at a later stop fabricates values for unread stops in between                                                                                     | src/engine/history/seek/store.ts:189 (Along.delete)                                                            |     – |     0 | medium   |
| D33 | A second projected drop brings the record back with its state from the first drop                                                                                | src/engine/history/seek/store.ts:192 (Along.delete)                                                            |     – |     0 | medium   |
| D34 | Clearing a store view can leave its previous values readable.                                                                                                    | src/engine/history/seek/store.ts:64 (Store.clear)                                                              |     – |     0 | low      |
| D35 | Reading a surviving subject’s pose through Masked.get can overflow the stack after projecting across many drops.                                                 | src/engine/history/seek/store.ts:84 (Masked.get)                                                               |     – |     0 | low      |
| D36 | Callable subjects stay strongly held after the host releases them.                                                                                               | src/engine/history/seek/store.ts:27 (Store.set)                                                                |     – |     0 | low      |
| D37 | A later store stage can erase a value explicitly set at an earlier stage.                                                                                        | src/engine/history/seek/store.ts:204 (take)                                                                    |     – |     0 | low      |
| D38 | Warming a projection can repeatedly scan the same subject's future pose masks.                                                                                   | src/engine/history/seek/masked.ts:43 (Masked.get)                                                              |     – |     0 | low      |
| D39 | Repeated clears grow one masked view's history without bound                                                                                                     | src/engine/history/seek/masked.ts:60 (Masked.clear)                                                            |     – |     0 | low      |
| D40 | Clearing a filled store leaves deleted keys permanently masked                                                                                                   | src/engine/history/seek/store.ts:100 (Filled.delete)                                                           |     – |     0 | low      |
| D41 | A second deletion can erase a prior stage's deletion                                                                                                             | src/engine/history/seek/store.ts:172 (Along.delete)                                                            |     – |     0 | medium   |
| D42 | Clearing an isolated masked store retains every cleared primitive entry                                                                                          | src/engine/history/seek/masked.ts:60 (clear)                                                                   |     – |     0 | low      |
| D43 | A write to an older Along view cannot interrupt a deletion run, so the value set at that earlier stage is lost to the deletion                                   | src/engine/history/seek/store.ts:208 (Along.behind)                                                            |     – |     0 | low      |
