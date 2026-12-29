# apps.stress.registry: saturation

Repeated blind reviews of the area `apps.stress.registry` (6 files, 315 lines) at the frozen commit
`b9e31f4e7e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.21. `skulkr ledger report apps.stress.registry` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.19 |    $0.06 |     1.1 |
|   2 | codex  |        2 |   2 |        5 |   5 |   0 |       10.0 |    5.0 |    66.7% | $0.23 |    $0.08 |     1.3 |
|   3 | codex  |        3 |   1 |        6 |   3 |   3 |        7.0 |    1.0 |    16.7% | $0.21 |    $0.10 |     1.3 |
|   4 | codex  |        4 |   1 |        7 |   3 |   1 |        8.1 |    1.1 |    17.5% | $0.20 |    $0.12 |     1.2 |
|   5 | codex  |        2 |   0 |        7 |   2 |   2 |        7.8 |    0.8 |     7.8% | $0.18 |    $0.14 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        20 |       24 |       26.9 |    2.9 |    11.6% |       – |
| all sources | Chao2     |        20 |       24 |        5.0 |    2.9 |    11.6% |       – |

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
| D13 | The step contract promises a sync timestamp that kiosk deliberately skips               | apps/stress/src/scenario.ts:17 (Scenario.step)       |     – |     0 | low      |
| D14 | The scenario contract omits the microtask checkpoint required by completion checks      | apps/stress/src/scenario.ts:22 (Scenario.verify)     |     – |     0 | medium   |
| D15 | The lane option points stress callers to an environment variable the CLI ignores        | apps/stress/src/scenario.ts:36 (MakeOptions.lanes)   |     – |     0 | low      |
| D16 | The check contract promises a hook that the browser never calls                         | apps/stress/src/scenario.ts:25 (Scenario.check)      |     – |     0 | low      |
| D17 | Soak duration can round down to zero frames                                             | apps/stress/src/registry.ts:50 (kiosk framesFor)     |     – |     0 | low      |
| D18 | Recorder backpressure waits forever if the stream closes before draining                | apps/stress/src/records.ts:36 (createRecorder.drain) |     – |     0 | medium   |
| D19 | Recorder leaves write errors unhandled when the queue stays below the high-water mark   | apps/stress/src/records.ts:36 (createRecorder.drain) |     – |     0 | medium   |
| D20 | A small recording cap can be exceeded by the cap marker alone                           | apps/stress/src/records.ts:28 (createRecorder.write) |     – |     0 | low      |
| D21 | Recorder writes invalid JSON lines for undefined records                                | apps/stress/src/records.ts:24 (createRecorder.write) |     – |     0 | low      |
| D22 | Ending a recorder leaves completion listeners attached                                  | apps/stress/src/records.ts:40 (createRecorder.end)   |     – |     0 | low      |
| D23 | Timeline size validation accepts workloads that cannot be constructed                   | apps/stress/src/registry.ts:52 (scenarios.timeline)  |     1 |     4 | medium   |
| D24 | Rig size validation accepts workloads that cannot be constructed                        | apps/stress/src/registry.ts:76 (scenarios.rig)       |     1 |     4 | medium   |
| D25 | The recorder can emit a cap marker before writing any record that fits                  | apps/stress/src/records.ts:32 (createRecorder.write) |     1 |     3 | low      |
| D26 | The idle benchmark accepts workload sizes it ignores                                    | apps/stress/src/registry.ts:31 (scenarios.idle)      |     2 |     2 | low      |
| D27 | An asynchronous verifier can finish after the benchmark has reported success            | apps/stress/src/scenario.ts:25 (Scenario.verify)     |     2 |     1 | medium   |
| D28 | A recorder can hang when its writable is destroyed with close events disabled           | apps/stress/src/records.ts:22 (createRecorder)       |     3 |     2 | low      |
| D29 | The recorder counts UTF-8 bytes against the cap but can write a different encoding      | apps/stress/src/records.ts:31 (createRecorder)       |     4 |     1 | low      |
