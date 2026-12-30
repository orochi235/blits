# core.history.seek.places: saturation

Repeated blind reviews of the area `core.history.seek.places` (1 file, 674 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.33. `skulkr ledger report core.history.seek.places` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   0 |        1 |   1 |   0 |          – |      – |        – | $0.33 |    $0.33 |     2.7 |
|   2 | codex  |        2 |   1 |        3 |   3 |   0 |        4.5 |    1.5 |    50.0% | $0.29 |    $0.21 |     1.8 |
|   3 | codex  |        2 |   1 |        4 |   3 |   1 |        5.0 |    1.0 |    45.0% | $0.31 |    $0.23 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        18 |       17 |       27.1 |   10.1 |    21.3% |       – |
| all sources | Chao2     |        18 |       17 |        3.0 |   10.1 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                           | where                                                                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Historical place lookups lose a dropped NaN subject                                                                                                              | src/engine/history/seek/places.ts:224 (Places.viewWith)                                                        |     – |     0 | low      |
| D2  | A projected drop leaves NaN visible to place lookups                                                                                                             | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     – |     0 | low      |
| D3  | A drop before the first sync blocks pruning of all later parked indices                                                                                          | src/engine/history/seek/places.ts:179 (Places.prune)                                                           |     – |     0 | medium   |
| D4  | Many replayed drops can overflow the stack when a projection reads a surviving subject                                                                           | src/engine/history/seek/places.ts:236 (Places.without)                                                         |     – |     0 | medium   |
| D5  | Replotting live objects accumulates finalization registrations                                                                                                   | src/engine/history/seek/places.ts:69 (Places.set)                                                              |     – |     0 | medium   |
| D6  | Parked object subjects remain past the seek window when membership stops changing.                                                                               | src/engine/history/seek/places.ts:167 (Places.drop)                                                            |     – |     0 | medium   |
| D7  | Seeking between a subject's drop and later re-placement returns its future index.                                                                                | src/engine/history/seek/places.ts:195 (Places.back)                                                            |     – |     0 | medium   |
| D8  | Reusing a freed index that lies past the plotted list leaves that subject without a position                                                                     | src/engine/history/seek/places.ts:107 (Places.place)                                                           |     – |     0 | medium   |
| D9  | While the clock is paused, drops and leavings keep piling up because pruning keys on mix time even though the tape is shedding the frames that could rewind them | src/engine/history/seek/places.ts:190 (Places.prune), src/engine/history/seek/leavings.ts:41 (Leavings.expire) |     – |     0 | medium   |
| D10 | Without a tape, a historical projection loses a dropped subject's spatial index                                                                                  | src/engine/history/seek/places.ts:221 (Places.backTo)                                                          |     – |     0 | medium   |
| D11 | Forward projection can miss a replayed placement when the subject is looked up using the opposite sign of zero.                                                  | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     – |     0 | low      |
| D12 | Replaying a placement after a replacement plot can assign the same index to two subjects.                                                                        | src/engine/history/seek/places.ts:124 (replayPlace)                                                            |     – |     0 | medium   |
| D13 | Replaying a placement inside Mix.call loses the index the placement originally returned.                                                                         | src/engine/history/seek/places.ts:252 (back)                                                                   |     – |     0 | medium   |
| D14 | Looking up a subject after projecting across many placements can overflow the stack.                                                                             | src/engine/history/seek/places.ts:142 (withPlace)                                                              |     – |     0 | medium   |
| D15 | Placement history keeps otherwise unreachable object subjects alive.                                                                                             | src/engine/history/seek/places.ts:120 (notePlace)                                                              |     – |     0 | medium   |
| D16 | Updating a newly allocated position through the plot array and calling moved leaves the position invisible.                                                      | src/engine/history/seek/places.ts:359 (positioned)                                                             |     – |     0 | medium   |
| D17 | A reused plotted index can appear in a direct probe but be omitted from the bounded lane fill.                                                                   | src/engine/history/seek/places.ts:113 (place)                                                                  |     – |     0 | medium   |
| D18 | A paged mix retains old placements and drops after the host expires their tape entries.                                                                          | src/engine/history/seek/places.ts:223 (prune)                                                                  |     – |     0 | medium   |
| D19 | Replaying a placement after a replacement plot can expose unwritten coordinates.                                                                                 | src/engine/history/seek/places.ts:161 (Places.replayPlace)                                                     |     – |     0 | medium   |
| D20 | Placing a subject on a new branch can give it a position from the discarded future.                                                                              | src/engine/history/seek/places.ts:135 (Places.place)                                                           |     – |     0 | medium   |
| D21 | Replaying a placement inside Mix.call erases the subject's current position                                                                                      | src/engine/history/seek/places.ts:142 (Places.place)                                                           |     – |     0 | medium   |
| D22 | A projected placement can share an index with another subject after a replot                                                                                     | src/engine/history/seek/places.ts:185 (Places.withPlace)                                                       |     – |     0 | medium   |
| D23 | Replaying a callback claims repeated placements in reverse order                                                                                                 | src/engine/history/seek/places.ts:135 (Places.place)                                                           |     – |     0 | medium   |
| D24 | A projection can read spare plot coordinates for an appended replay index                                                                                        | src/engine/history/seek/places.ts:187 (withPlace)                                                              |     – |     0 | medium   |
| D25 | A coarse sampling grid can expire a placement or drop while its frame is still readable                                                                          | src/engine/history/seek/places.ts:265 (prune)                                                                  |     – |     0 | medium   |
| D26 | Discarded tape branches leave their placement indices reserved                                                                                                   | src/engine/history/seek/places.ts:276 (prune)                                                                  |     – |     0 | medium   |
| D27 | The bound checker skips a placed undefined subject                                                                                                               | src/engine/history/seek/places.ts:579 (subjectAt)                                                              |     – |     0 | low      |
| D28 | Replaying a placement at a high index leaves the lower vacant indices unavailable for later placements                                                           | src/engine/history/seek/places.ts:263 (opens)                                                                  |     – |     0 | medium   |
| D29 | Aging paused frames discards placement changes needed by earlier retained frames                                                                                 | src/engine/history/seek/places.ts:413 (Places.prune)                                                           |     1 |     1 | medium   |
| D30 | The first placement after an idle pause skips indices whose drops aged out                                                                                       | src/engine/history/seek/places.ts:413 (Places.prune)                                                           |     – |     0 | low      |
| D31 | Placing the same subject on a new branch overwrites the position reserved for its old branch                                                                     | src/engine/history/seek/places.ts:187 (place)                                                                  |     2 |     1 | medium   |
| D32 | Grouped replay loses the recorded index of a NaN subject                                                                                                         | src/engine/history/seek/places.ts:46 (matchesPlace)                                                            |     2 |     2 | low      |
| D33 | Replaying a drop made before a replacement plot removes the newly plotted subject                                                                                | src/engine/history/seek/places.ts:207 (set)                                                                    |     3 |     1 | medium   |
