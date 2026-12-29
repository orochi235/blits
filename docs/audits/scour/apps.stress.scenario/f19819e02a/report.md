# apps.stress.scenario: saturation

Repeated blind reviews of the area `apps.stress.scenario` (5 files, 168 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Stopped: D13 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.29. `skulkr ledger report apps.stress.scenario` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.12 |    $0.12 |     0.5 |
|   2 | codex  |        3 |   2 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.19 |    $0.10 |     1.0 |
|   3 | codex  |        2 |   1 |        4 |   3 |   0 |        6.0 |    2.0 |    33.3% | $0.17 |    $0.12 |     0.8 |
|   4 | codex  |        0 |   0 |        4 |   3 |   0 |        6.3 |    2.3 |    37.5% | $0.07 |    $0.14 |     0.3 |
|   5 | codex  |        1 |   0 |        4 |   3 |   0 |        6.4 |    2.4 |    34.3% | $0.14 |    $0.17 |     0.6 |
|   6 | codex  |        3 |   0 |        4 |   1 |   2 |        4.2 |    0.2 |     5.6% | $0.17 |    $0.22 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       12 |       14.3 |    2.3 |    19.0% |       – |
| all sources | Chao2     |        15 |       12 |        6.0 |    2.3 |    19.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                                | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|----------|
| D1  | Digest mistakes unsupported options for run directories                                 | apps/stress/src/cli.ts:9 (digest dispatch)           |     – |     0 | low      |
| D2  | Random pick promises a value for an empty selection                                     | apps/stress/src/rng.ts:21 (rng.pick)                 |     – |     0 | low      |
| D3  | The digest command throws on a missing run directory.                                   | apps/stress/src/cli.ts:9 (digest dispatch)           |     – |     0 | low      |
| D4  | Grid cells with invalid readings inherit another cell's color                           | apps/stress/src/grid.ts:23 (grid)                    |     – |     0 | low      |
| D5  | The fallback view renders the idle animation as a constant black square.                | apps/stress/src/grid.ts:16 (grid)                    |     – |     0 | medium   |
| D6  | Finite readings can produce invalid grid colors.                                        | apps/stress/src/grid.ts:43 (drawGrid)                |     – |     0 | low      |
| D7  | Digest rejects a capture path printed by the runner.                                    | apps/stress/src/cli.ts:6 (top-level digest dispatch) |     – |     0 | low      |
| D8  | Run failures escape the CLI as uncaught exceptions.                                     | apps/stress/src/cli.ts:22 (top-level run dispatch)   |     – |     0 | low      |
| D9  | Digest rejects valid relative directory names that start with a hyphen.                 | apps/stress/src/cli.ts:6 (digest dispatch)           |     – |     0 | low      |
| D10 | Digest silently reads the working directory when given an explicitly empty path.        | apps/stress/src/cli.ts:10 (digest dispatch)          |     – |     0 | low      |
| D11 | Fallback grid draws seams between adjacent opaque cells                                 | apps/stress/src/grid.ts:48 (drawGrid)                |     – |     0 | low      |
| D12 | The synchronous scenario check prevents done handlers from running during final checks. | apps/stress/src/scenario.ts:24 (Scenario.check)      |     – |     0 | medium   |
| D13 | The step contract promises a sync timestamp that kiosk deliberately skips               | apps/stress/src/scenario.ts:17 (Scenario.step)       |     1 |     5 | low      |
| D14 | The scenario contract omits the microtask checkpoint required by completion checks      | apps/stress/src/scenario.ts:22 (Scenario.verify)     |     2 |     1 | medium   |
| D15 | The lane option points stress callers to an environment variable the CLI ignores        | apps/stress/src/scenario.ts:36 (MakeOptions.lanes)   |     2 |     2 | low      |
| D16 | The check contract promises a hook that the browser never calls                         | apps/stress/src/scenario.ts:25 (Scenario.check)      |     3 |     2 | low      |
