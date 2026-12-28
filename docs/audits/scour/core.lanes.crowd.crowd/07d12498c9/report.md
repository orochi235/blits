# core.lanes.crowd.crowd: saturation

Repeated blind reviews of the area `core.lanes.crowd.crowd` (4 files, 847 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.40. `skulkr ledger report core.lanes.crowd.crowd` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.44 |    $0.11 |     3.6 |
|   2 | codex  |        4 |   2 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.45 |    $0.15 |     2.7 |
|   3 | codex  |        5 |   2 |        8 |   5 |   1 |       11.3 |    3.3 |    32.1% | $0.41 |    $0.16 |     2.6 |
|   4 | codex  |        5 |   4 |       12 |   9 |   1 |       25.5 |   13.5 |    49.3% | $0.65 |    $0.16 |     3.8 |
|   5 | codex  |        4 |   1 |       13 |   7 |   4 |       17.9 |    4.9 |    25.9% | $0.80 |    $0.21 |     4.2 |
|   6 | codex  |        1 |   0 |       13 |   7 |   3 |       19.8 |    6.8 |    27.2% | $0.62 |    $0.26 |     3.8 |
|   7 | codex  |        3 |   3 |       16 |  10 |   3 |       30.3 |   14.3 |    36.4% | $0.97 |    $0.27 |     4.8 |
|   8 | codex  |        1 |   0 |       16 |   9 |   4 |       24.9 |    8.9 |    30.7% | $0.46 |    $0.30 |     2.8 |
|   9 | codex  |        2 |   2 |       18 |  11 |   4 |       31.4 |   13.4 |    36.0% | $0.52 |    $0.30 |     3.2 |
|  10 | codex  |        2 |   1 |       19 |  12 |   3 |       40.6 |   21.6 |    37.9% | $0.47 |    $0.30 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        6 |       13.5 |    7.5 |    53.6% |       – |
| all sources | Chao2     |        10 |       19 |       10.0 |   21.6 |    37.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                                                                        | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A silent crowd motion can hide a retarget on its first audible probe                                   | src/engine/lanes/crowd/crowd.ts:460 (rows)                                                   |     1 |     1 | medium   |
| D2  | Crowd keys and motion signals receive an increasingly stale dt                                         | src/engine/lanes/crowd/crowd.ts:360 (rows)                                                   |     1 |     3 | medium   |
| D3  | A NaN signal weight poisons the crowd's cached motion fold                                             | src/engine/lanes/crowd/crowd.ts:462 (rows)                                                   |     1 |     3 | medium   |
| D4  | A retarget queued during a fill can be missed by a later crowd row                                     | src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale)                                          |     1 |     1 | medium   |
| D5  | Retargeting a lodged tween overwrites the data needed to recover its previous sample.                  | src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale)                                          |     2 |     2 | medium   |
| D6  | A silent crowd probe can make a later audible probe reuse a sample the voice never gave.               | src/engine/lanes/crowd/bare.ts:84 (bareRows)                                                 |     2 |     1 | medium   |
| D7  | Repeated edits of one stale stretch grow the stale-row queue without bound.                            | src/engine/lanes/crowd/crowd.ts:174 (Crowd.restale)                                          |     3 |     1 | medium   |
| D8  | Fixing a muted tween can invoke its easing for a sample that was never read.                           | src/engine/lanes/crowd/bare.ts:85 (bareRows)                                                 |     3 |     1 | low      |
| D9  | A crowd motion ignores a due change that its own weight signal queues while it is being probed         | src/engine/lanes/crowd/crowd.ts:402 (rows)                                                   |     4 |     3 | medium   |
| D10 | Changing a stretch during a fill drops the bare sample that fill published                             | src/engine/lanes/crowd/bare.ts:142 (unbare)                                                  |     4 |     2 | medium   |
| D11 | Rebuilding a bare sample can change the value an earlier probe already read                            | src/engine/lanes/crowd/bare.ts:143 (unbare)                                                  |     4 |     1 | medium   |
| D12 | Removing a crowd motion's subject from its weight signal throws                                        | src/engine/lanes/crowd/crowd.ts:392 (rows)                                                   |     4 |     2 | medium   |
| D13 | A zero-weight refill loses a crowd motion sample that was already read in the same frame               | src/engine/lanes/crowd/crowd.ts:398 (rows)                                                   |     5 |     1 | medium   |
| D14 | Packed crowd keys apply easing at an exact interior stop                                               | src/engine/lanes/crowd/crowd.ts:386 (rows)                                                   |     7 |     1 | medium   |
| D15 | Wide tween refills reconstruct a backward-held sample before its first frame                           | src/engine/lanes/crowd/bare.ts:170 (unbareLane)                                              |     7 |     1 | medium   |
| D16 | A nested probe can lose the current bare tween contribution                                            | src/engine/lanes/crowd/bare.ts:97 (bareRows)                                                 |     7 |     3 | medium   |
| D17 | Retargeting or retiring a tween can call its easing again for a frame already read                     | src/engine/lanes/crowd/bare.ts:146 (unbare), src/engine/lanes/crowd/bare.ts:171 (unbareLane) |     9 |     1 | medium   |
| D18 | A probe made by an earlier crowd row is missed by later rows in the same loop                          | src/engine/lanes/crowd/crowd.ts:317 (rows)                                                   |     9 |     1 | medium   |
| D19 | A crowd fill's bare tween loop can resample a tween that a nested probe already read in the same frame | src/engine/lanes/crowd/bare.ts:42 (bareRows)                                                 |    10 |     1 | medium   |
