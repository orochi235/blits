# apps.stress.records: saturation

Repeated blind reviews of the area `apps.stress.records` (5 files, 97 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (1.4%). The next defect should cost about $0.72. `skulkr scour report apps.stress.records` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.08 |    $0.01 |     0.8 |
|   2 | codex  |        7 |   0 |        8 |   1 |   7 |        8.0 |    0.0 |     0.4% | $0.09 |    $0.02 |     1.0 |
|   3 | codex  |        8 |   1 |        9 |   1 |   2 |        9.2 |    0.2 |     1.4% | $0.10 |    $0.03 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |        9.2 |    0.2 |     1.4% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    0.2 |     1.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|----------|
| D1  | Recorder backpressure waits forever if the stream closes before draining              | apps/stress/src/records.ts:36 (createRecorder.drain) |     1 |     3 | medium   |
| D2  | Recorder leaves write errors unhandled when the queue stays below the high-water mark | apps/stress/src/records.ts:36 (createRecorder.drain) |     1 |     3 | medium   |
| D3  | A small recording cap can be exceeded by the cap marker alone                         | apps/stress/src/records.ts:28 (createRecorder.write) |     1 |     3 | low      |
| D4  | Recorder writes invalid JSON lines for undefined records                              | apps/stress/src/records.ts:24 (createRecorder.write) |     1 |     3 | low      |
| D5  | Ending a recorder leaves completion listeners attached                                | apps/stress/src/records.ts:40 (createRecorder.end)   |     1 |     2 | low      |
| D6  | Digest mistakes unsupported options for run directories                               | apps/stress/src/cli.ts:9 (digest dispatch)           |     1 |     2 | low      |
| D7  | Tiling can turn a near-square grid into thin strips                                   | apps/stress/src/paint.ts:10 (tiling)                 |     1 |     3 | low      |
| D8  | Random pick promises a value for an empty selection                                   | apps/stress/src/rng.ts:21 (rng.pick)                 |     1 |     3 | low      |
| D9  | The digest command throws on a missing run directory.                                 | apps/stress/src/cli.ts:9 (digest dispatch)           |     3 |     1 | low      |
