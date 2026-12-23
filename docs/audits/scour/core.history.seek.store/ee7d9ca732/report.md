# core.history.seek.store: saturation

Repeated blind reviews of the area `core.history.seek.store` (3 files, 742 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D29 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr scour report core.history.seek.store` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   2 |        5 |   5 |   0 |          – |      – |        – | $0.23 |    $0.05 |     1.8 |
|   2 | codex  |        4 |   1 |        6 |   5 |   1 |        8.5 |    2.5 |    51.0% | $0.25 |    $0.08 |     2.2 |
|   3 | codex  |        5 |   2 |        8 |   7 |   0 |       22.0 |   14.0 |    60.0% | $0.28 |    $0.09 |     2.1 |
|   4 | codex  |        3 |   3 |       11 |  10 |   0 |       44.8 |   33.8 |    71.6% | $0.30 |    $0.10 |     1.9 |
|   5 | codex  |        5 |   3 |       14 |  11 |   2 |       38.2 |   24.2 |    56.0% | $0.22 |    $0.09 |     1.4 |
|   6 | codex  |        6 |   2 |       17 |  12 |   3 |       37.0 |   20.0 |    45.5% | $0.30 |    $0.09 |     1.8 |
|   7 | codex  |        2 |   0 |       17 |  11 |   4 |       30.0 |   13.0 |    37.7% | $0.35 |    $0.11 |     2.4 |
|   8 | codex  |        3 |   1 |       18 |  12 |   3 |       39.0 |   21.0 |    38.6% | $0.26 |    $0.12 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       10 |       13.3 |    3.3 |    20.2% |       – |
| all sources | Chao2     |        13 |       29 |        8.0 |   14.8 |    26.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                           | where                                                                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Historical place lookups lose a dropped NaN subject                                                                                                              | src/engine/history/seek/places.ts:224 (Places.viewWith)                                                        |     – |     0 | low      |
| D2  | A projected drop leaves NaN visible to place lookups                                                                                                             | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     – |     0 | low      |
| D3  | A drop before the first sync blocks pruning of all later parked indices                                                                                          | src/engine/history/seek/places.ts:179 (Places.prune)                                                           |     – |     0 | medium   |
| D4  | Many replayed drops can overflow the stack when a projection reads a surviving subject                                                                           | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     – |     0 | medium   |
| D5  | Deleting a key at a later stop fabricates values for unread stops in between                                                                                     | src/engine/history/seek/store.ts:189 (Along.delete)                                                            |     – |     0 | medium   |
| D6  | Replotting live objects accumulates finalization registrations                                                                                                   | src/engine/history/seek/places.ts:69 (Places.set)                                                              |     – |     0 | medium   |
| D7  | Parked object subjects remain past the seek window when membership stops changing.                                                                               | src/engine/history/seek/places.ts:167 (Places.drop)                                                            |     – |     0 | medium   |
| D8  | Seeking between a subject's drop and later re-placement returns its future index.                                                                                | src/engine/history/seek/places.ts:195 (Places.back)                                                            |     – |     0 | medium   |
| D9  | Reusing a freed index that lies past the plotted list leaves that subject without a position                                                                     | src/engine/history/seek/places.ts:107 (Places.place)                                                           |     – |     0 | medium   |
| D10 | While the clock is paused, drops and leavings keep piling up because pruning keys on mix time even though the tape is shedding the frames that could rewind them | src/engine/history/seek/places.ts:190 (Places.prune), src/engine/history/seek/leavings.ts:41 (Leavings.expire) |     – |     0 | medium   |
| D11 | A second projected drop brings the record back with its state from the first drop                                                                                | src/engine/history/seek/store.ts:192 (Along.delete)                                                            |     1 |     1 | medium   |
| D12 | Without a tape, a historical projection loses a dropped subject's spatial index                                                                                  | src/engine/history/seek/places.ts:221 (Places.backTo)                                                          |     – |     0 | medium   |
| D13 | Forward projection can miss a replayed placement when the subject is looked up using the opposite sign of zero.                                                  | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     – |     0 | low      |
| D14 | Replaying a placement after a replacement plot can assign the same index to two subjects.                                                                        | src/engine/history/seek/places.ts:124 (replayPlace)                                                            |     1 |     1 | medium   |
| D15 | Replaying a placement inside Mix.call loses the index the placement originally returned.                                                                         | src/engine/history/seek/places.ts:252 (back)                                                                   |     1 |     1 | medium   |
| D16 | Looking up a subject after projecting across many placements can overflow the stack.                                                                             | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     – |     0 | medium   |
| D17 | Placement history keeps otherwise unreachable object subjects alive.                                                                                             | src/engine/history/seek/places.ts:120 (notePlace)                                                              |     – |     0 | medium   |
| D18 | Updating a newly allocated position through the plot array and calling moved leaves the position invisible.                                                      | src/engine/history/seek/places.ts:359 (positioned)                                                             |     – |     0 | medium   |
| D19 | Clearing a store view can leave its previous values readable.                                                                                                    | src/engine/history/seek/store.ts:64 (Store.clear)                                                              |     – |     0 | low      |
| D20 | A reused plotted index can appear in a direct probe but be omitted from the bounded lane fill.                                                                   | src/engine/history/seek/places.ts:113 (place)                                                                  |     – |     0 | medium   |
| D21 | A paged mix retains old placements and drops after the host expires their tape entries.                                                                          | src/engine/history/seek/places.ts:223 (prune)                                                                  |     – |     0 | medium   |
| D22 | Reading a surviving subject’s pose through Masked.get can overflow the stack after projecting across many drops.                                                 | src/engine/history/seek/store.ts:84 (Masked.get)                                                               |     6 |     1 | low      |
| D23 | Replaying a placement after a replacement plot can expose unwritten coordinates.                                                                                 | src/engine/history/seek/places.ts:161 (Places.replayPlace)                                                     |     1 |     3 | medium   |
| D24 | Callable subjects stay strongly held after the host releases them.                                                                                               | src/engine/history/seek/store.ts:27 (Store.set)                                                                |     1 |     1 | low      |
| D25 | A later store stage can erase a value explicitly set at an earlier stage.                                                                                        | src/engine/history/seek/store.ts:204 (take)                                                                    |     2 |     1 | low      |
| D26 | Placing a subject on a new branch can give it a position from the discarded future.                                                                              | src/engine/history/seek/places.ts:135 (Places.place)                                                           |     3 |     1 | medium   |
| D27 | Warming a projection can repeatedly scan the same subject's future pose masks.                                                                                   | src/engine/history/seek/masked.ts:43 (Masked.get)                                                              |     3 |     1 | low      |
| D28 | Replaying a placement inside Mix.call erases the subject's current position                                                                                      | src/engine/history/seek/places.ts:142 (Places.place)                                                           |     4 |     2 | medium   |
| D29 | A projected placement can share an index with another subject after a replot                                                                                     | src/engine/history/seek/places.ts:185 (Places.withPlace)                                                       |     4 |     5 | medium   |
| D30 | Repeated clears grow one masked view's history without bound                                                                                                     | src/engine/history/seek/masked.ts:60 (Masked.clear)                                                            |     4 |     2 | low      |
| D31 | Replaying a callback claims repeated placements in reverse order                                                                                                 | src/engine/history/seek/places.ts:135 (Places.place)                                                           |     5 |     1 | medium   |
| D32 | Clearing a filled store leaves deleted keys permanently masked                                                                                                   | src/engine/history/seek/store.ts:100 (Filled.delete)                                                           |     5 |     1 | low      |
| D33 | A second deletion can erase a prior stage's deletion                                                                                                             | src/engine/history/seek/store.ts:172 (Along.delete)                                                            |     5 |     3 | medium   |
| D34 | A projection can read spare plot coordinates for an appended replay index                                                                                        | src/engine/history/seek/places.ts:187 (withPlace)                                                              |     6 |     1 | medium   |
| D35 | A coarse sampling grid can expire a placement or drop while its frame is still readable                                                                          | src/engine/history/seek/places.ts:265 (prune)                                                                  |     6 |     2 | medium   |
| D36 | Discarded tape branches leave their placement indices reserved                                                                                                   | src/engine/history/seek/places.ts:276 (prune)                                                                  |     8 |     1 | medium   |
