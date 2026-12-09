# core.history.seek.places: saturation

Repeated blind reviews of the area `core.history.seek.places` (2 files, 591 lines) at the frozen commit
`26b67aeebd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.history.seek.places` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   7 |        8 |   8 |   0 |          – |      – |        – | $0.32 |    $0.04 |     3.3 |
|   2 | codex  |        4 |   1 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.27 |    $0.07 |     2.8 |
|   3 | codex  |        7 |   2 |       11 |   5 |   4 |       13.1 |    2.1 |    14.6% | $0.29 |    $0.08 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       22 |       30.8 |    8.8 |    20.8% |       – |
| all sources | Chao2     |         8 |       22 |        3.0 |    8.8 |    20.8% |       – |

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
| D9  | Reusing a freed index that lies past the plotted list leaves that subject without a position                                                                     | src/engine/history/seek/places.ts:107 (Places.place)                                                           |     1 |     2 | medium   |
| D10 | While the clock is paused, drops and leavings keep piling up because pruning keys on mix time even though the tape is shedding the frames that could rewind them | src/engine/history/seek/places.ts:190 (Places.prune), src/engine/history/seek/leavings.ts:41 (Leavings.expire) |     – |     0 | medium   |
| D11 | A second projected drop brings the record back with its state from the first drop                                                                                | src/engine/history/seek/store.ts:192 (Along.delete)                                                            |     – |     0 | medium   |
| D12 | Without a tape, a historical projection loses a dropped subject's spatial index                                                                                  | src/engine/history/seek/places.ts:221 (Places.backTo)                                                          |     – |     0 | medium   |
| D13 | Forward projection can miss a replayed placement when the subject is looked up using the opposite sign of zero.                                                  | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     1 |     2 | low      |
| D14 | Replaying a placement after a replacement plot can assign the same index to two subjects.                                                                        | src/engine/history/seek/places.ts:124 (replayPlace)                                                            |     1 |     3 | medium   |
| D15 | Replaying a placement inside Mix.call loses the index the placement originally returned.                                                                         | src/engine/history/seek/places.ts:252 (back)                                                                   |     1 |     2 | medium   |
| D16 | Looking up a subject after projecting across many placements can overflow the stack.                                                                             | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     1 |     3 | medium   |
| D17 | Placement history keeps otherwise unreachable object subjects alive.                                                                                             | src/engine/history/seek/places.ts:120 (notePlace)                                                              |     1 |     2 | medium   |
| D18 | Updating a newly allocated position through the plot array and calling moved leaves the position invisible.                                                      | src/engine/history/seek/places.ts:359 (positioned)                                                             |     1 |     1 | medium   |
| D19 | Clearing a store view can leave its previous values readable.                                                                                                    | src/engine/history/seek/store.ts:64 (Store.clear)                                                              |     1 |     1 | low      |
| D20 | A reused plotted index can appear in a direct probe but be omitted from the bounded lane fill.                                                                   | src/engine/history/seek/places.ts:113 (place)                                                                  |     2 |     1 | medium   |
| D21 | A paged mix retains old placements and drops after the host expires their tape entries.                                                                          | src/engine/history/seek/places.ts:223 (prune)                                                                  |     3 |     1 | medium   |
| D22 | Reading a surviving subject’s pose through Masked.get can overflow the stack after projecting across many drops.                                                 | src/engine/history/seek/store.ts:84 (Masked.get)                                                               |     3 |     1 | low      |
