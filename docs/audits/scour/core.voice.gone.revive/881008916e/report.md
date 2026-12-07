# core.voice.gone.revive: saturation

Repeated blind reviews of the area `core.voice.gone.revive` (3 files, 934 lines) at the frozen commit
`881008916e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.voice.gone.revive` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.34 |    $0.04 |     2.5 |
|   2 | codex  |        8 |   4 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.32 |    $0.05 |     2.3 |
|   3 | codex  |        9 |   3 |       15 |   8 |   4 |       20.3 |    5.3 |    21.3% | $0.29 |    $0.06 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       20.3 |    5.3 |    21.3% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    5.3 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1  | Paging a voice loses released motion runs still needed for rewind                        | src/engine/voice/gone/revive.ts:132 (packVoice)                |     – |     0 | high     |
| D2  | Paging loses changes queued for subjects that have never been probed                     | src/engine/voice/gone/revive.ts:137 (packVoice)                |     – |     0 | medium   |
| D3  | Paged voices lose the frame time at which a backdated departure was decided              | src/engine/voice/gone/revive.ts:121 (pageVoice)                |     – |     0 | medium   |
| D4  | Repeated paging accumulates finalizer registrations on a retained handle                 | src/engine/voice/gone/revive.ts:82 (Outs.add)                  |     – |     0 | medium   |
| D5  | Paging overwrites stretches when their change frames interleave                          | src/engine/voice/gone/lives.ts:240 (prune)                     |     3 |     1 | medium   |
| D6  | Restoring stretches collapses distinct changes made in one frame at one voice time       | src/engine/voice/gone/lives.ts:27 (same)                       |     – |     0 | medium   |
| D7  | Paging two releases of one subject in a frame loses its first life                       | src/engine/voice/gone/lives.ts:66 (release)                    |     – |     0 | medium   |
| D8  | Pruning at the inclusive history edge loses the pose read before a late change           | src/engine/voice/gone/lives.ts:207 (outlived)                  |     – |     0 | medium   |
| D9  | Released motion history treats signed zeros as different subject IDs                     | src/engine/voice/gone/lives.ts:150 (runThen)                   |     – |     0 | low      |
| D10 | Paging a retired voice loses step-send counts still held in memory                       | src/engine/voice/gone/revive.ts:139 (packVoice)                |     1 |     3 | medium   |
| D11 | A revived voice uses retirement-time band state for earlier frames                       | src/engine/voice/gone/revive.ts:139 (packVoice)                |     – |     0 | medium   |
| D12 | Departed anchors lose the first or last cued voice when completion order differs         | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)     |     – |     0 | medium   |
| D13 | Earliest and latest queries lose mark-time extrema after departure                       | src/engine/voice/gone/departed.ts:78 (DepartedIndex.add)       |     – |     0 | medium   |
| D14 | Combined filters lose matches that are interior to each individual filter                | src/engine/voice/gone/departed.ts:83 (DepartedIndex.add)       |     – |     0 | medium   |
| D15 | A nested owner can leave its children's departed scopes behind                           | src/engine/voice/gone/departed.ts:58 (DepartedIndex.add)       |     – |     0 | medium   |
| D16 | Dropping owners leaves empty maps for their transient scores                             | src/engine/voice/gone/departed.ts:92 (DepartedIndex.dropOwner) |     – |     0 | medium   |
| D17 | Explicit score queries lose a child's marks when its owner leaves                        | src/engine/voice/gone/departed.ts:87 (DepartedIndex.add)       |     – |     0 | medium   |
| D18 | A departed child's frozen mark drifts as its surviving owner's clock advances.           | src/engine/voice/gone/departed.ts:60 (DepartedIndex.add)       |     – |     0 | medium   |
| D19 | A next anchor can lose its nearest future start after cancellations.                     | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)     |     – |     0 | low      |
| D20 | A departed child can lose a mark that becomes the next mark after its owner seeks        | src/engine/voice/gone/departed.ts:183 (DepartedIndex.put)      |     1 |     1 | medium   |
| D21 | Distinct names and tags can collapse into one departure bucket                           | src/engine/voice/gone/departed.ts:260 (keyOf)                  |     1 |     3 | low      |
| D22 | A live motion patch retains expired released runs until another known subject is dropped | src/engine/voice/gone/lives.ts:63 (release)                    |     1 |     2 | medium   |
| D23 | Paged stretches can be restored into the life before a same-frame drop                   | src/engine/voice/gone/lives.ts:209 (restretch)                 |     1 |     3 | medium   |
| D24 | Release history grows without advancing mix time during a pause                          | src/engine/voice/gone/lives.ts:68 (release)                    |     1 |     1 | medium   |
| D25 | Paging a retired voice can remove release history from a patch that still plays          | src/engine/voice/gone/revive.ts:129 (pageVoice)                |     1 |     1 | medium   |
| D26 | The missing paged voice check skips an earlier paused frame at the retirement timestamp  | src/engine/voice/gone/revive.ts:106 (Outs.missing)             |     1 |     2 | medium   |
| D27 | Pausing an owner can erase a child's future mark from next queries                       | src/engine/voice/gone/departed.ts:200 (pass)                   |     2 |     2 | medium   |
| D28 | A stored voice can still answer anchors after a seek removes its cue                     | src/engine/voice/gone/departed.ts:109 (add)                    |     2 |     2 | medium   |
| D29 | A revived pending voice loses live updates to its start anchor                           | src/engine/voice/gone/revive.ts:248 (reviveVoice)              |     2 |     1 | medium   |
| D30 | Forgetting a child while its owner is paused permanently moves its start mark            | src/engine/voice/gone/departed.ts:92 (add)                     |     2 |     1 | medium   |
| D31 | Future-only departures stay resident after their marks pass                              | src/engine/voice/gone/departed.ts:199 (DepartedIndex.pass)     |     3 |     1 | medium   |
| D32 | A revived voice asks for stagger answers it already gave                                 | src/engine/voice/gone/revive.ts:162 (packVoice)                |     3 |     1 | medium   |
