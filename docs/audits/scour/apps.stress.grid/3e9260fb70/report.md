# apps.stress.grid: saturation

Repeated blind reviews of the area `apps.stress.grid` (5 files, 135 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.72). The next defect should cost about $0.17. `skulkr scour report apps.stress.grid` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.11 |    $0.05 |     1.1 |
|   2 | codex  |        1 |   0 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.10 |    $0.10 |     1.1 |
|   3 | codex  |        2 |   2 |        4 |   3 |   1 |        5.0 |    1.0 |    45.0% | $0.12 |    $0.08 |     1.5 |
|   4 | codex  |        1 |   1 |        5 |   4 |   1 |        7.3 |    2.3 |    57.1% | $0.14 |    $0.09 |     0.7 |
|   5 | codex  |        1 |   0 |        5 |   3 |   2 |        6.8 |    1.8 |    32.1% | $0.15 |    $0.12 |     0.6 |
|   6 | codex  |        0 |   0 |        5 |   3 |   2 |        6.9 |    1.9 |    33.8% | $0.07 |    $0.14 |     0.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        1 |        1.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         9 |        9 |        6.0 |    2.4 |    21.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                | first | codex | severity |
|-----|----------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|----------|
| D1  | Digest mistakes unsupported options for run directories                          | apps/stress/src/cli.ts:9 (digest dispatch)           |     – |     0 | low      |
| D2  | Tiling can turn a near-square grid into thin strips                              | apps/stress/src/paint.ts:10 (tiling)                 |     – |     0 | low      |
| D3  | Random pick promises a value for an empty selection                              | apps/stress/src/rng.ts:21 (rng.pick)                 |     – |     0 | low      |
| D4  | The digest command throws on a missing run directory.                            | apps/stress/src/cli.ts:9 (digest dispatch)           |     – |     0 | low      |
| D5  | Grid cells with invalid readings inherit another cell's color                    | apps/stress/src/grid.ts:23 (grid)                    |     – |     0 | low      |
| D6  | The fallback view renders the idle animation as a constant black square.         | apps/stress/src/grid.ts:16 (grid)                    |     – |     0 | medium   |
| D7  | Finite readings can produce invalid grid colors.                                 | apps/stress/src/grid.ts:43 (drawGrid)                |     – |     0 | low      |
| D8  | Digest rejects a capture path printed by the runner.                             | apps/stress/src/cli.ts:6 (top-level digest dispatch) |     1 |     2 | low      |
| D9  | Run failures escape the CLI as uncaught exceptions.                              | apps/stress/src/cli.ts:22 (top-level run dispatch)   |     1 |     1 | low      |
| D10 | Digest rejects valid relative directory names that start with a hyphen.          | apps/stress/src/cli.ts:6 (digest dispatch)           |     3 |     1 | low      |
| D11 | Digest silently reads the working directory when given an explicitly empty path. | apps/stress/src/cli.ts:10 (digest dispatch)          |     3 |     1 | low      |
| D12 | Fallback grid draws seams between adjacent opaque cells                          | apps/stress/src/grid.ts:48 (drawGrid)                |     4 |     2 | low      |
