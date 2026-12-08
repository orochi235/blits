# core.gpu.mirror: saturation

Repeated blind reviews of the area `core.gpu.mirror` (5 files, 607 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.gpu.mirror` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.21 |    $0.04 |     1.7 |
|   2 | codex  |        5 |   1 |        6 |   2 |   4 |        6.3 |    0.3 |     4.0% | $0.30 |    $0.08 |     2.0 |
|   3 | codex  |        6 |   3 |        9 |   5 |   1 |       12.3 |    3.3 |    26.0% | $0.25 |    $0.08 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |       12.3 |    3.3 |    26.0% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    3.3 |    26.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                 | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|---------------------------------------|------:|------:|----------|
| D1  | Dropping a registered subject with no motion number leaves its old first stretch in the mirror | src/gpu/numbering.ts:70 (unmetAt)     |     1 |     3 | medium   |
| D2  | Repeated GPU subjects keep stale motion rows after a retarget                                  | src/gpu/numbering.ts:31 (constructor) |     1 |     3 | medium   |
| D3  | A failed mirror construction leaves its watch attached                                         | src/gpu/mirror.ts:58 (constructor)    |     1 |     3 | medium   |
| D4  | The mirror calls motion initializers for subjects the voice cannot reach                       | src/gpu/numbering.ts:34 (constructor) |     1 |     1 | medium   |
| D5  | Long stagger delays defeat the precision of the mirror's release times                         | src/gpu/mirror.ts:163 (prepare)       |     1 |     2 | low      |
| D6  | Closed GPU sides retain the last frame's value-region owners and backing array.                | src/gpu/region.ts:25 (Regions)        |     2 |     1 | low      |
| D7  | A failed row advance drops pending work for the other rows.                                    | src/gpu/mirror.ts:173 (prepare)       |     3 |     1 | medium   |
| D8  | A retarget during mirror setup can leave an already visited subject permanently unmet.         | src/gpu/mirror.ts:78 (number)         |     3 |     1 | low      |
| D9  | Rebasing a long stagger against the undelayed clock loses motion time.                         | src/gpu/run-row.ts:38 (putRun)        |     3 |     1 | low      |
