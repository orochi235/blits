# apps.stress.scenarios.rig: saturation

Repeated blind reviews of the area `apps.stress.scenarios.rig` (5 files, 566 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.69). The next defect should cost about $0.30. `skulkr ledger report apps.stress.scenarios.rig` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        6 |   6 |   0 |          – |      – |        – | $0.11 |    $0.02 |     1.1 |
|   2 | codex  |        6 |   1 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.19 |    $0.04 |     1.7 |
|   3 | codex  |        8 |   0 |        7 |   1 |   2 |        7.2 |    0.2 |     2.0% | $0.17 |    $0.07 |     1.2 |
|   4 | codex  |        4 |   3 |       10 |   4 |   2 |       13.0 |    3.0 |    15.0% | $0.22 |    $0.07 |     1.3 |
|   5 | codex  |        3 |   1 |       11 |   3 |   4 |       11.9 |    0.9 |     7.8% | $0.17 |    $0.08 |     0.9 |
|   6 | codex  |        3 |   2 |       13 |   5 |   3 |       16.5 |    3.5 |    15.5% | $0.18 |    $0.08 |     1.0 |
|   7 | codex  |        3 |   0 |       13 |   4 |   3 |       15.3 |    2.3 |    11.0% | $0.15 |    $0.09 |     0.7 |
|   8 | codex  |        3 |   2 |       15 |   6 |   3 |       20.3 |    5.3 |    16.4% | $0.19 |    $0.09 |     1.2 |
|   9 | codex  |        3 |   3 |       18 |   9 |   3 |       30.0 |   12.0 |    23.7% | $0.20 |    $0.09 |     1.5 |
|  10 | codex  |        2 |   0 |       18 |   7 |   5 |       22.4 |    4.4 |    16.3% | $0.21 |    $0.10 |     1.6 |
|  11 | codex  |        3 |   1 |       19 |   8 |   3 |       28.7 |    9.7 |    18.6% | $0.18 |    $0.10 |     1.4 |
|  12 | codex  |        2 |   0 |       19 |   7 |   4 |       24.6 |    5.6 |    15.1% | $0.25 |    $0.12 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        4 |        4.0 |    0.0 |     6.0% |       – |
| all sources | Chao2     |        12 |       19 |       12.0 |    5.6 |    15.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                      | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Rig's browser demo advances its clock by a fixed amount per render                        | apps/stress/src/scenarios/rig/scenario.ts:162 (step)       |     1 |     3 | medium   |
| D2  | Gait crossfades run in the frame driver outside the mix                                   | apps/stress/src/scenarios/rig/scenario.ts:126 (drive)      |     1 |     4 | medium   |
| D3  | The IK reach envelope continues while the mix is paused                                   | apps/stress/src/scenarios/rig/scenario.ts:145 (drive)      |     1 |     4 | medium   |
| D4  | The Rig mix has no history for panel scrubbing                                            | apps/stress/src/scenarios/rig/scenario.ts:69 (rig)         |     1 |     3 | medium   |
| D5  | The rotation checkpoint skips the bulk output that the benchmark reads                    | apps/stress/src/scenarios/rig/scenario.ts:228 (checkpoint) |     1 |     3 | medium   |
| D6  | Quaternion comparison can treat an invalid rotation as an exact match                     | apps/stress/src/scenarios/rig/expect.ts:82 (angle)         |     1 |     3 | medium   |
| D7  | Sampled rig frames charge correctness checks to step time                                 | apps/stress/src/scenarios/rig/scenario.ts:162 (step)       |     1 |     2 | medium   |
| D8  | The rig drawing saturates most of the IK reach                                            | apps/stress/src/scenarios/rig/view.ts:30 (near)            |     1 |     1 | low      |
| D9  | Animated joints can cross into adjacent rows or clip at the canvas edge.                  | apps/stress/src/scenarios/rig/view.ts:44 (draw)            |     2 |     2 | low      |
| D10 | The rig drawing reserves columns for characters that do not exist                         | apps/stress/src/scenarios/rig/view.ts:42 (draw)            |     4 |     5 | low      |
| D11 | The rig updates its gait and arm weight inputs without reporting their changes to the mix | apps/stress/src/scenarios/rig/scenario.ts:159 (drive)      |     4 |     1 | low      |
| D12 | Rechecking a rig mutates the previous findings and can duplicate its summaries            | apps/stress/src/scenarios/rig/scenario.ts:270 (check)      |     4 |     3 | low      |
| D13 | Short runs lose in-run checkpoints because duplicate draws collapse them                  | apps/stress/src/scenarios/rig/scenario.ts:37 (rig)         |     5 |     2 | low      |
| D14 | A non-finite position makes the run's worst-error statistic unusable                      | apps/stress/src/scenarios/rig/scenario.ts:210 (checkpoint) |     6 |     1 | low      |
| D15 | Interrupted gait transitions can finish well short of the configured crossfade duration   | apps/stress/src/scenarios/rig/scenario.ts:136 (drive)      |     6 |     1 | low      |
| D16 | The IK arm is drawn moving downward when the hold raises it                               | apps/stress/src/scenarios/rig/view.ts:57 (draw)            |     8 |     1 | low      |
| D17 | Browser drawing pulls the entire rig a second time                                        | apps/stress/src/scenarios/rig/scenario.ts:290 (draw)       |     8 |     1 | low      |
| D18 | A completed gait fade leaves the outgoing gaits active for an extra frame                 | apps/stress/src/scenarios/rig/gait.ts:14 (crossfade)       |     9 |     3 | low      |
| D19 | Capped findings count repeated samples of the same bone as separate bones                 | apps/stress/src/scenarios/rig/scenario.ts:262 (finish)     |     9 |     1 | low      |
| D20 | Editing a finding returned by check changes the results of later checks                   | apps/stress/src/scenarios/rig/scenario.ts:302 (check)      |     9 |     4 | low      |
| D21 | Holding the rig clock in the panel produces false blend failures at the checkpoint        | apps/stress/src/scenarios/rig/scenario.ts:207 (checkpoint) |    11 |     2 | medium   |
