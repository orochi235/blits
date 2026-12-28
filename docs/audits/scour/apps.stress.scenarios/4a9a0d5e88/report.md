# apps.stress.scenarios: saturation

Repeated blind reviews of the area `apps.stress.scenarios` (3 files, 230 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.71). The next defect should cost about $0.23. `skulkr ledger report apps.stress.scenarios` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        5 |   5 |   0 |          – |      – |        – | $0.10 |    $0.02 |     0.9 |
|   2 | codex  |        7 |   0 |        5 |   0 |   5 |        5.0 |    0.0 |     0.0% | $0.13 |    $0.05 |     1.1 |
|   3 | codex  |        8 |   3 |        8 |   3 |   0 |       10.0 |    2.0 |    11.1% | $0.14 |    $0.05 |     1.4 |
|   4 | codex  |        7 |   1 |        9 |   2 |   2 |        9.8 |    0.8 |     4.8% | $0.16 |    $0.06 |     1.0 |
|   5 | codex  |        7 |   0 |        9 |   2 |   0 |        9.8 |    0.8 |     4.3% | $0.15 |    $0.08 |     1.4 |
|   6 | codex  |        4 |   3 |       12 |   5 |   0 |       20.3 |    8.3 |    13.4% | $0.18 |    $0.07 |     1.1 |
|   7 | codex  |        2 |   0 |       12 |   4 |   1 |       14.6 |    2.6 |    10.5% | $0.13 |    $0.08 |     0.6 |
|   8 | codex  |        1 |   0 |       12 |   4 |   0 |       17.3 |    5.3 |    10.1% | $0.14 |    $0.09 |     0.7 |
|   9 | codex  |        1 |   0 |       12 |   4 |   0 |       17.3 |    5.3 |    10.0% | $0.14 |    $0.11 |     0.7 |
|  10 | codex  |        1 |   1 |       13 |   5 |   0 |       22.0 |    9.0 |    12.5% | $0.16 |    $0.11 |     0.9 |
|  11 | codex  |        1 |   0 |       13 |   4 |   1 |       15.7 |    2.7 |     9.8% | $0.18 |    $0.12 |     1.0 |
|  12 | codex  |        1 |   0 |       13 |   4 |   0 |       18.5 |    5.5 |     9.4% | $0.14 |    $0.13 |     0.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        1 |        1.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        12 |       13 |       12.0 |    5.5 |     9.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | Heatmap hand-animates the heat fade and workload cycle from frame numbers     | apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)       |     1 |     5 | medium   |
| D2  | Heatmap stops retargeting at the low end of its supported size range          | apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)       |     1 |     5 | medium   |
| D3  | Heatmap's first check leaves its clock ahead of subsequent checks and steps   | apps/stress/src/scenarios/heatmap/scenario.ts:155 (check)        |     1 |     6 | medium   |
| D4  | Heatmap's lane check can miss a divergence between saved frames               | apps/stress/src/scenarios/heatmap/scenario.ts:130 (twinFindings) |     1 |     4 | medium   |
| D5  | Heatmap cannot provide panel scrubbing without mix history                    | apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine)        |     1 |     5 | medium   |
| D6  | Heatmap fills spill into empty tiles at fractional row boundaries             | apps/stress/src/scenarios/heatmap/view.ts:17 (draw)              |     1 |     3 | low      |
| D7  | Idle cannot provide panel scrubbing without mix history                       | apps/stress/src/scenarios/idle.ts:15 (idle)                      |     1 |     5 | medium   |
| D8  | Heatmap animation time advances with the display frame count.                 | apps/stress/src/scenarios/heatmap/scenario.ts:59 (advance)       |     3 |     3 | medium   |
| D9  | Idle animation time advances with the display frame count.                    | apps/stress/src/scenarios/idle.ts:35 (step)                      |     3 |     3 | medium   |
| D10 | The idle demo renders a constant black square.                                | apps/stress/src/scenarios/idle.ts:31 (idle)                      |     3 |     1 | medium   |
| D11 | Settlement failures report the wrong elapsed time since the cell's last tick. | apps/stress/src/scenarios/heatmap/scenario.ts:102 (settled)      |     4 |     1 | low      |
| D12 | Browser drawing can display the previous frame or caller-modified pixels      | apps/stress/src/scenarios/heatmap/scenario.ts:167 (draw)         |     6 |     1 | low      |
| D13 | Closing the heatmap leaves the lane snapshots allocated                       | apps/stress/src/scenarios/heatmap/scenario.ts:174 (close)        |     6 |     1 | low      |
| D14 | Dense heatmaps skip entire rows or columns of cells                           | apps/stress/src/scenarios/heatmap/view.ts:19 (draw)              |     6 |     4 | medium   |
| D15 | Heatmap charges lane-check snapshot work to benchmark read time               | apps/stress/src/scenarios/heatmap/scenario.ts:168 (heatmap)      |    10 |     3 | medium   |
