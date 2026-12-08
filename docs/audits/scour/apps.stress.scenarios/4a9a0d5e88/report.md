# apps.stress.scenarios: saturation

Repeated blind reviews of the area `apps.stress.scenarios` (3 files, 230 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D2 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.46. `skulkr scour report apps.stress.scenarios` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.10 |    $0.01 |     0.9 |
|   2 | codex  |        7 |   0 |        7 |   1 |   6 |        7.0 |    0.0 |     0.6% | $0.13 |    $0.03 |     1.1 |
|   3 | codex  |        8 |   3 |       10 |   3 |   1 |       11.0 |    1.0 |     9.8% | $0.14 |    $0.04 |     1.4 |
|   4 | codex  |        7 |   1 |       11 |   2 |   3 |       11.5 |    0.5 |     3.2% | $0.16 |    $0.05 |     1.0 |
|   5 | codex  |        7 |   0 |       11 |   2 |   0 |       11.8 |    0.8 |     3.4% | $0.15 |    $0.06 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       11 |       11.8 |    0.8 |     3.4% |       – |
| all sources | Chao2     |         5 |       11 |        5.0 |    0.8 |     3.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | Heatmap hand-animates the heat fade and workload cycle from frame numbers     | apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)       |     1 |     5 | medium   |
| D2  | Heatmap stops retargeting at the low end of its supported size range          | apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)       |     1 |     5 | medium   |
| D3  | Heatmap's first check leaves its clock ahead of subsequent checks and steps   | apps/stress/src/scenarios/heatmap/scenario.ts:155 (check)        |     1 |     5 | medium   |
| D4  | Heatmap's lane check can miss a divergence between saved frames               | apps/stress/src/scenarios/heatmap/scenario.ts:130 (twinFindings) |     1 |     3 | medium   |
| D5  | Heatmap cannot provide panel scrubbing without mix history                    | apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine)        |     1 |     5 | medium   |
| D6  | Heatmap fills spill into empty tiles at fractional row boundaries             | apps/stress/src/scenarios/heatmap/view.ts:17 (draw)              |     1 |     3 | low      |
| D7  | Idle cannot provide panel scrubbing without mix history                       | apps/stress/src/scenarios/idle.ts:15 (idle)                      |     1 |     5 | medium   |
| D8  | Heatmap animation time advances with the display frame count.                 | apps/stress/src/scenarios/heatmap/scenario.ts:59 (advance)       |     3 |     3 | medium   |
| D9  | Idle animation time advances with the display frame count.                    | apps/stress/src/scenarios/idle.ts:35 (step)                      |     3 |     3 | medium   |
| D10 | The idle demo renders a constant black square.                                | apps/stress/src/scenarios/idle.ts:31 (idle)                      |     3 |     1 | medium   |
| D11 | Settlement failures report the wrong elapsed time since the cell's last tick. | apps/stress/src/scenarios/heatmap/scenario.ts:102 (settled)      |     4 |     1 | low      |
