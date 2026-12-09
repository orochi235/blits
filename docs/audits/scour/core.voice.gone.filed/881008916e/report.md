# core.voice.gone.filed: saturation

Repeated blind reviews of the area `core.voice.gone.filed` (2 files, 470 lines) at the frozen commit
`881008916e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.6%). The next defect should cost about $0.23. `skulkr scour report core.voice.gone.filed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   7 |        8 |   8 |   0 |          – |      – |        – | $0.20 |    $0.02 |     2.0 |
|   2 | codex  |        5 |   2 |       10 |   7 |   3 |       14.1 |    4.1 |    29.0% | $0.26 |    $0.05 |     2.2 |
|   3 | codex  |        7 |   0 |       11 |   5 |   3 |       13.8 |    2.8 |    15.6% | $0.20 |    $0.06 |     1.6 |
|   4 | codex  |        4 |   2 |       14 |   8 |   3 |       22.0 |    8.0 |    26.7% | $0.37 |    $0.07 |     1.8 |
|   5 | codex  |        2 |   1 |       15 |   8 |   4 |       21.4 |    6.4 |    24.6% | $0.37 |    $0.09 |     1.6 |
|   6 | codex  |        3 |   0 |       15 |   7 |   4 |       20.1 |    5.1 |    19.6% | $0.37 |    $0.12 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        8 |       15.0 |    7.0 |    68.1% |       – |
| all sources | Chao2     |         6 |       15 |        6.0 |    5.1 |    19.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1  | Queries for unrelated primitive subjects grow the long-group cache without bound                           | src/engine/voice/gone/filed.ts:215 (Filed.ask)                 |     4 |     1 | medium   |
| D2  | Short named lists return gone voices in completion order                                                   | src/engine/voice/gone/filed.ts:236 (Filed.under)               |     – |     0 | low      |
| D3  | Rebuilding the gone index leaves voices attached to obsolete groups                                        | src/engine/voice/gone/gone.ts:57 (goneIndex)                   |     1 |     1 | medium   |
| D4  | A failed store write can duplicate a voice and lose another from the gone list                             | src/engine/voice/gone/gone.ts:136 (expireGone)                 |     3 |     1 | medium   |
| D5  | Retiring a sparsely queried wide group retains its entire subject list across idle syncs                   | src/engine/voice/gone/filed.ts:154 (Filed.unfile)              |     1 |     3 | medium   |
| D6  | A NaN subject prevents equivalent wide lists from sharing an index group                                   | src/engine/voice/gone/filed.ts:303 (equal)                     |     1 |     3 | low      |
| D7  | Rounding the scan cutoff can skip a voice already outside the history window                               | src/engine/voice/gone/gone.ts:128 (expireGone)                 |     1 |     3 | low      |
| D8  | Expiry keeps scanning for out-of-order voices after the disorder is gone                                   | src/engine/voice/gone/gone.ts:128 (expireGone)                 |     1 |     5 | medium   |
| D9  | Paging a general voice walks and copies every permanently retained general voice                           | src/engine/voice/gone/gone.ts:47 (remove)                      |     1 |     2 | medium   |
| D10 | Expiring a single named voice shifts the entire retained history                                           | src/engine/voice/gone/gone.ts:157 (expireGone)                 |     1 |     2 | medium   |
| D11 | Repeated voices on the fifth wide subject list each create a separate group                                | src/engine/voice/gone/filed.ts:239 (Filed.match)               |     1 |     2 | medium   |
| D12 | Sweeping a group can leave its subject's gone voices out of ID order                                       | src/engine/voice/gone/filed.ts:259 (Filed.under)               |     2 |     1 | medium   |
| D13 | Seeking to an empty gone list can pin the discarded voices indefinitely                                    | src/engine/voice/gone/gone.ts:55 (goneIndex)                   |     2 |     2 | medium   |
| D14 | Departed anchors lose the first or last cued voice when completion order differs                           | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)     |     – |     0 | medium   |
| D15 | Earliest and latest queries lose mark-time extrema after departure                                         | src/engine/voice/gone/departed.ts:78 (DepartedIndex.add)       |     – |     0 | medium   |
| D16 | Combined filters lose matches that are interior to each individual filter                                  | src/engine/voice/gone/departed.ts:83 (DepartedIndex.add)       |     – |     0 | medium   |
| D17 | A nested owner can leave its children's departed scopes behind                                             | src/engine/voice/gone/departed.ts:58 (DepartedIndex.add)       |     – |     0 | medium   |
| D18 | Dropping owners leaves empty maps for their transient scores                                               | src/engine/voice/gone/departed.ts:92 (DepartedIndex.dropOwner) |     – |     0 | medium   |
| D19 | Explicit score queries lose a child's marks when its owner leaves                                          | src/engine/voice/gone/departed.ts:87 (DepartedIndex.add)       |     – |     0 | medium   |
| D20 | A departed child's frozen mark drifts as its surviving owner's clock advances.                             | src/engine/voice/gone/departed.ts:60 (DepartedIndex.add)       |     – |     0 | medium   |
| D21 | A next anchor can lose its nearest future start after cancellations.                                       | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)     |     – |     0 | low      |
| D22 | A departed child can lose a mark that becomes the next mark after its owner seeks                          | src/engine/voice/gone/departed.ts:183 (DepartedIndex.put)      |     – |     0 | medium   |
| D23 | Distinct names and tags can collapse into one departure bucket                                             | src/engine/voice/gone/departed.ts:260 (keyOf)                  |     – |     0 | low      |
| D24 | Pausing an owner can erase a child's future mark from next queries                                         | src/engine/voice/gone/departed.ts:200 (pass)                   |     – |     0 | medium   |
| D25 | A stored voice can still answer anchors after a seek removes its cue                                       | src/engine/voice/gone/departed.ts:109 (add)                    |     – |     0 | medium   |
| D26 | Forgetting a child while its owner is paused permanently moves its start mark                              | src/engine/voice/gone/departed.ts:92 (add)                     |     – |     0 | medium   |
| D27 | Future-only departures stay resident after their marks pass                                                | src/engine/voice/gone/departed.ts:199 (DepartedIndex.pass)     |     – |     0 | medium   |
| D28 | Rewinding before a paged voice's departure leaves its discarded marks in the index.                        | src/engine/voice/gone/departed.ts:218 (DepartedIndex.back)     |     – |     0 | medium   |
| D29 | A forgotten voice returns an inherited function for an absent custom mark named constructor.               | src/engine/voice/gone/departed.ts:68 (departedMark)            |     – |     0 | low      |
| D30 | Departure pruning drops the next mark for a pending voice placed in the past.                              | src/engine/voice/gone/departed.ts:205 (DepartedIndex.pass)     |     – |     0 | medium   |
| D31 | A source mix prunes a departed mark before a later mix on the same transport can use it as a start anchor. | src/engine/voice/gone/departed.ts:205 (DepartedIndex.pass)     |     – |     0 | medium   |
| D32 | Retired voices are never expired and keep accumulating while the transport stays paused                    | src/engine/voice/gone/gone.ts:158 (expireGone)                 |     4 |     1 | medium   |
| D33 | Sweeping dead groups that overlap can stall a sync                                                         | src/engine/voice/gone/filed.ts:183 (Filed.sweep)               |     4 |     1 | medium   |
| D34 | A history store can reenter expiry while the same gone list is mid-compaction, corrupting it               | src/engine/voice/gone/gone.ts:172 (expireGone)                 |     5 |     1 | medium   |
