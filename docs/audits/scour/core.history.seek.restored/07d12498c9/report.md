# core.history.seek.restored: saturation

Repeated blind reviews of the area `core.history.seek.restored` (5 files, 843 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (6.1%). The next defect should cost about $0.33. `skulkr scour report core.history.seek.restored` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.2 |
|   2 | codex  |       11 |   2 |       13 |   4 |   9 |       13.4 |    0.4 |     3.3% | $0.24 |    $0.04 |     2.2 |
|   3 | codex  |       12 |   2 |       15 |   4 |   4 |       16.3 |    1.3 |     6.1% | $0.21 |    $0.05 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       16.3 |    1.3 |     6.1% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    1.3 |     6.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                     | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | A live voice retains the first rewind's discarded subject records indefinitely              | src/engine/history/seek/restored.ts:133 (Restored.back)   |     1 |     3 | medium   |
| D2  | Dropped value keys remain in restored voices indefinitely                                   | src/engine/history/seek/restored.ts:240 (Restored.delete) |     1 |     3 | medium   |
| D3  | Historical place lookups lose a dropped NaN subject                                         | src/engine/history/seek/places.ts:224 (Places.viewWith)   |     1 |     3 | low      |
| D4  | A projected drop leaves NaN visible to place lookups                                        | src/engine/history/seek/places.ts:236 (Places.without)    |     1 |     2 | low      |
| D5  | A drop before the first sync blocks pruning of all later parked indices                     | src/engine/history/seek/places.ts:179 (Places.prune)      |     1 |     2 | medium   |
| D6  | A second rewind at the same mix time moves an older lazy restoration forward in frame order | src/engine/history/seek/restored.ts:143 (Restored.back)   |     1 |     3 | medium   |
| D7  | A paging error corrupts the index of remaining leavings                                     | src/engine/history/seek/leavings.ts:39 (Leavings.expire)  |     1 |     3 | medium   |
| D8  | Many replayed drops can overflow the stack when a projection reads a surviving subject      | src/engine/history/seek/places.ts:236 (Places.without)    |     1 |     1 | medium   |
| D9  | Deleting a key at a later stop fabricates values for unread stops in between                | src/engine/history/seek/store.ts:189 (Along.delete)       |     1 |     3 | medium   |
| D10 | Replotting live objects accumulates finalization registrations                              | src/engine/history/seek/places.ts:69 (Places.set)         |     1 |     3 | medium   |
| D11 | A fade after a frame's read is treated as already complete in that frame                    | src/engine/history/seek/leavings.ts:60 (Leavings.at)      |     1 |     2 | medium   |
| D12 | Parked object subjects remain past the seek window when membership stops changing.          | src/engine/history/seek/places.ts:167 (Places.drop)       |     2 |     2 | medium   |
| D13 | Seeking between a subject's drop and later re-placement returns its future index.           | src/engine/history/seek/places.ts:195 (Places.back)       |     2 |     1 | medium   |
| D14 | A throwing target callback can leave an unrestored record marked current.                   | src/engine/history/seek/restored.ts:200 (Restored.from)   |     3 |     1 | medium   |
| D15 | Voice leavings outlive the history window when no more subjects leave.                      | src/engine/history/seek/leavings.ts:15 (Leavings)         |     3 |     1 | medium   |
