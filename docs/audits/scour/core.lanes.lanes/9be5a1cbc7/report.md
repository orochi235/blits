# core.lanes.lanes: saturation

Repeated blind reviews of the area `core.lanes.lanes` (4 files, 937 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.33. `skulkr scour report core.lanes.lanes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.26 |    $0.06 |     1.8 |
|   2 | codex  |        4 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.49 |    $0.15 |     2.9 |
|   3 | codex  |        6 |   3 |        8 |   5 |   0 |       14.7 |    6.7 |    28.6% | $0.38 |    $0.14 |     2.9 |
|   4 | codex  |        4 |   3 |       11 |   8 |   0 |       32.0 |   21.0 |    40.6% | $0.62 |    $0.16 |     3.6 |
|   5 | codex  |        5 |   2 |       13 |   7 |   3 |       19.5 |    6.5 |    25.1% | $0.48 |    $0.17 |     2.9 |
|   6 | codex  |        5 |   1 |       14 |   7 |   1 |       22.8 |    8.8 |    23.6% | $0.62 |    $0.20 |     3.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        7 |        8.0 |    1.0 |    16.1% |       – |
| all sources | Chao2     |         6 |       14 |        6.0 |    8.8 |    23.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | A thrown patch can leave a partial lane fill marked current                           | src/engine/lanes/lanes.ts:365 (begin)          |     1 |     3 | medium   |
| D2  | A nested probe can overwrite the voice list of an in-progress first fold              | src/engine/lanes/meet.ts:192 (foldNow)         |     1 |     4 | medium   |
| D3  | Retrying a failed first fold can skip a newly reached voice for the rest of the frame | src/engine/lanes/meet.ts:74 (meet)             |     1 |     3 | medium   |
| D4  | Moving a plotted subject into an off-lane bound can leave its contribution skipped    | src/engine/lanes/lanes.ts:294 (prepare)        |     1 |     1 | medium   |
| D5  | A finder that throws once leaves bounded voices skipped on retry                      | src/engine/lanes/lanes.ts:294 (prepare)        |     2 |     1 | medium   |
| D6  | A level change during a fill can leave later probes reading the old level.            | src/engine/lanes/lanes.ts:330 (current)        |     3 |     1 | medium   |
| D7  | Incremental lane retirement keeps watching balls from expired voices.                 | src/engine/lanes/lanes.ts:359 (begin)          |     3 |     1 | medium   |
| D8  | Cueing and expiring voices without probing accumulates retired voices.                | src/engine/lanes/lanes.ts:279 (touch)          |     3 |     1 | medium   |
| D9  | A nested first fold overwrites the outer patch's contribution weight                  | src/engine/lanes/meet.ts:195 (foldNow)         |     4 |     3 | medium   |
| D10 | Numbering a subject inside a patch drops the outer probe's lane stamp                 | src/engine/lanes/lanes.ts:320 (Lanes.prepare)  |     4 |     3 | medium   |
| D11 | A vector carrying both an angle and a quaternion can fail to report rest              | src/engine/lanes/lanes.ts:447 (Lanes.rests)    |     4 |     3 | medium   |
| D12 | A nested probe can fold the outer subject's first contribution twice                  | src/engine/lanes/lanes.ts:375 (begin)          |     5 |     1 | medium   |
| D13 | A fill that throws can change the reported weight of a lane it never reached          | src/engine/lanes/lanevoices.ts:52 (reported)   |     5 |     2 | medium   |
| D14 | Touch compaction can leave retired bounded event voices in the lane search            | src/engine/lanes/lanes.ts:296 (compactTouches) |     6 |     1 | low      |
