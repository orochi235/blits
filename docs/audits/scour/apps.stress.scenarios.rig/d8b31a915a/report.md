# apps.stress.scenarios.rig: saturation

Repeated blind reviews of the area `apps.stress.scenarios.rig` (4 files, 566 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.29). The next defect should cost about $1.28. `skulkr scour report apps.stress.scenarios.rig` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.11 |    $0.01 |     1.1 |
|   2 | codex  |        6 |   1 |        9 |   3 |   6 |        9.4 |    0.4 |     4.0% | $0.19 |    $0.03 |     1.7 |
|   3 | codex  |        8 |   0 |        9 |   1 |   2 |        9.2 |    0.2 |     1.4% | $0.17 |    $0.05 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |        9.2 |    0.2 |     1.4% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    0.2 |     1.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                   | where                                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Rig's browser demo advances its clock by a fixed amount per render       | apps/stress/src/scenarios/rig/scenario.ts:162 (step)       |     1 |     3 | medium   |
| D2  | Gait crossfades run in the frame driver outside the mix                  | apps/stress/src/scenarios/rig/scenario.ts:126 (drive)      |     1 |     3 | medium   |
| D3  | The IK reach envelope continues while the mix is paused                  | apps/stress/src/scenarios/rig/scenario.ts:145 (drive)      |     1 |     3 | medium   |
| D4  | The Rig mix has no history for panel scrubbing                           | apps/stress/src/scenarios/rig/scenario.ts:69 (rig)         |     1 |     3 | medium   |
| D5  | The rotation checkpoint skips the bulk output that the benchmark reads   | apps/stress/src/scenarios/rig/scenario.ts:228 (checkpoint) |     1 |     3 | medium   |
| D6  | Quaternion comparison can treat an invalid rotation as an exact match    | apps/stress/src/scenarios/rig/expect.ts:82 (angle)         |     1 |     3 | medium   |
| D7  | Sampled rig frames charge correctness checks to step time                | apps/stress/src/scenarios/rig/scenario.ts:162 (step)       |     1 |     2 | medium   |
| D8  | The rig drawing saturates most of the IK reach                           | apps/stress/src/scenarios/rig/view.ts:30 (near)            |     1 |     1 | low      |
| D9  | Animated joints can cross into adjacent rows or clip at the canvas edge. | apps/stress/src/scenarios/rig/view.ts:44 (draw)            |     2 |     2 | low      |
