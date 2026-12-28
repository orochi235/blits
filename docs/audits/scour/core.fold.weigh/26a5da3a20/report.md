# core.fold.weigh: saturation

Repeated blind reviews of the area `core.fold.weigh` (2 files, 640 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.56, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.56. `skulkr ledger report core.fold.weigh` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   3 |        4 |   4 |   0 |          – |      – |        – | $0.48 |    $0.12 |     2.9 |
|   2 | codex  |        5 |   1 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.43 |    $0.15 |     2.9 |
|   3 | codex  |        4 |   0 |        6 |   0 |   5 |        6.0 |    0.0 |     0.0% | $0.38 |    $0.21 |     2.4 |
|   4 | codex  |        3 |   0 |        6 |   0 |   2 |        6.0 |    0.0 |     0.0% | $0.36 |    $0.27 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        21 |       12 |       13.1 |    1.1 |     8.3% |       – |
| all sources | Chao2     |        21 |       12 |        4.0 |    1.1 |     8.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                                                       | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An owner's stateful weight keeps its future state after a mix seek back               | src/engine/fold/weigh.ts:156 (ownerBase)                                                    |     – |     0 | medium   |
| D2  | Motion history under an owner ignores rewinds inside the retained window              | src/engine/fold/weigh.ts:100 (leastSince)                                                   |     – |     0 | medium   |
| D3  | A nested probe of the same voice overwrites the outer callback's setting              | src/engine/fold/weigh.ts:33 (prime)                                                         |     – |     0 | medium   |
| D4  | An owner's level weight stays stale when the level changes between probes             | src/engine/fold/weigh.ts:138 (ownerBase)                                                    |     – |     0 | medium   |
| D5  | Changing an unrelated input can advance a stateful owner twice in one frame.          | src/engine/fold/weigh.ts:169 (ownerBase)                                                    |     – |     0 | medium   |
| D6  | Owner weight signals miss subject-scoped host values in a projection.                 | src/engine/fold/weigh.ts:178 (ownerBase)                                                    |     – |     0 | medium   |
| D7  | Seeking before a subject has taken any fixed steps invents reads at intervening syncs | src/engine/fold/step-batches.ts:60 (batchEnds)                                              |     1 |     2 | medium   |
| D8  | Capped history replays steps skipped before a callback threw                          | src/engine/fold/step-batches.ts:22 (noteBatch)                                              |     2 |     3 | medium   |
| D9  | Capped batch history grows indefinitely when a sampler keeps throwing                 | src/engine/fold/step-batches.ts:26 (noteBatch)                                              |     – |     0 | low      |
| D10 | Paged seeks lose the capped batch boundaries needed to restore sparse probes          | src/engine/fold/step-batches.ts:27 (noteBatch)                                              |     – |     0 | medium   |
| D11 | A catch-up read loses its capped substeps once the underlying frame times expire      | src/engine/fold/step-batches.ts:23 (noteBatch)                                              |     1 |     3 | medium   |
| D12 | The spatial cutoff check can permanently warn from a stale dt                         | src/engine/fold/weigh.ts:421 (diagnosticWeight)                                             |     1 |     3 | low      |
| D13 | A handle rebuild erases capped reads needed by earlier mix seeks                      | src/engine/fold/step-batches.ts:16 (noteBatch)                                              |     1 |     3 | medium   |
| D14 | An unread fresh voice gives its weight signal an elapsed gap it never steps           | src/engine/fold/weigh.ts:380 (weightAhead), src/engine/fold/weigh.ts:421 (diagnosticWeight) |     2 |     2 | medium   |
