# core.lanes.crowd.crowd: saturation

Repeated blind reviews of the area `core.lanes.crowd.crowd` (4 files, 847 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next defect would cost about $0.52, over the limit of $0.34 (4× the $0.08 going rate). The next defect should cost about $0.52. `skulkr scour report core.lanes.crowd.crowd` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.44 |    $0.11 |     3.6 |
|   2 | codex  |        4 |   2 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.45 |    $0.15 |     2.7 |
|   3 | codex  |        5 |   2 |        8 |   5 |   1 |       11.3 |    3.3 |    32.1% | $0.41 |    $0.16 |     2.6 |
|   4 | codex  |        5 |   4 |       12 |   8 |   2 |       24.0 |   12.0 |    38.1% | $0.65 |    $0.16 |     3.8 |
|   5 | codex  |        4 |   1 |       13 |   6 |   5 |       15.9 |    2.9 |    19.3% | $0.80 |    $0.21 |     4.2 |
|   6 | codex  |        1 |   0 |       13 |   6 |   4 |       16.8 |    3.8 |    20.6% | $0.62 |    $0.26 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        6 |        7.5 |    1.5 |    18.0% |       – |
| all sources | Chao2     |         6 |       13 |        6.0 |    3.8 |    20.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                               | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A silent crowd motion can hide a retarget on its first audible probe                           | src/engine/lanes/crowd/crowd.ts:460 (rows)          |     1 |     1 | medium   |
| D2  | Crowd keys and motion signals receive an increasingly stale dt                                 | src/engine/lanes/crowd/crowd.ts:360 (rows)          |     1 |     3 | medium   |
| D3  | A NaN signal weight poisons the crowd's cached motion fold                                     | src/engine/lanes/crowd/crowd.ts:462 (rows)          |     1 |     3 | medium   |
| D4  | A retarget queued during a fill can be missed by a later crowd row                             | src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale) |     1 |     2 | medium   |
| D5  | Retargeting a lodged tween overwrites the data needed to recover its previous sample.          | src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale) |     2 |     2 | medium   |
| D6  | A silent crowd probe can make a later audible probe reuse a sample the voice never gave.       | src/engine/lanes/crowd/bare.ts:84 (bareRows)        |     2 |     1 | medium   |
| D7  | Repeated edits of one stale stretch grow the stale-row queue without bound.                    | src/engine/lanes/crowd/crowd.ts:174 (Crowd.restale) |     3 |     1 | medium   |
| D8  | Fixing a muted tween can invoke its easing for a sample that was never read.                   | src/engine/lanes/crowd/bare.ts:85 (bareRows)        |     3 |     1 | low      |
| D9  | A crowd motion ignores a due change that its own weight signal queues while it is being probed | src/engine/lanes/crowd/crowd.ts:402 (rows)          |     4 |     3 | medium   |
| D10 | Changing a stretch during a fill drops the bare sample that fill published                     | src/engine/lanes/crowd/bare.ts:142 (unbare)         |     4 |     2 | medium   |
| D11 | Rebuilding a bare sample can change the value an earlier probe already read                    | src/engine/lanes/crowd/bare.ts:143 (unbare)         |     4 |     1 | medium   |
| D12 | Removing a crowd motion's subject from its weight signal throws                                | src/engine/lanes/crowd/crowd.ts:392 (rows)          |     4 |     2 | medium   |
| D13 | A zero-weight refill loses a crowd motion sample that was already read in the same frame       | src/engine/lanes/crowd/crowd.ts:398 (rows)          |     5 |     1 | medium   |
