# apps.stress.scenarios.kiosk: saturation

Repeated blind reviews of the area `apps.stress.scenarios.kiosk` (3 files, 238 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.21. `skulkr ledger report apps.stress.scenarios.kiosk` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.19 |    $0.05 |     1.2 |
|   2 | codex  |        6 |   3 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.14 |    $0.05 |     1.3 |
|   3 | codex  |        5 |   1 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.15 |    $0.06 |     1.2 |
|   4 | codex  |        2 |   2 |       10 |   6 |   1 |       15.6 |    5.6 |    31.8% | $0.27 |    $0.07 |     1.2 |
|   5 | codex  |        2 |   0 |       10 |   4 |   3 |       12.1 |    2.1 |    15.3% | $0.28 |    $0.10 |     1.0 |
|   6 | codex  |        3 |   0 |       10 |   4 |   1 |       12.5 |    2.5 |    17.3% | $0.41 |    $0.14 |     1.6 |
|   7 | codex  |        0 |   0 |       10 |   4 |   1 |       12.6 |    2.6 |    17.6% | $0.16 |    $0.16 |     1.2 |
|   8 | codex  |        2 |   2 |       12 |   6 |   1 |       18.6 |    6.6 |    24.9% | $0.26 |    $0.15 |     1.6 |
|   9 | codex  |        1 |   0 |       12 |   5 |   2 |       17.6 |    5.6 |    18.9% | $0.17 |    $0.17 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.0 |    0.0 |    16.7% |       – |
| all sources | Chao2     |         9 |       12 |        9.0 |    5.6 |    18.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                        | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|------:|------:|----------|
| D1  | The browser kiosk advances on a synthetic frame clock                                                   | apps/stress/src/scenarios/kiosk/scenario.ts:46 (host)        |     1 |     3 | medium   |
| D2  | The browser kiosk mix has no history of its own for panel seeking                                       | apps/stress/src/scenarios/kiosk/scenario.ts:30 (kiosk)       |     1 |     3 | medium   |
| D3  | A zero-frame run reports drift for a wall pattern it never cued                                         | apps/stress/src/scenarios/kiosk/scenario.ts:130 (settle)     |     1 |     3 | low      |
| D4  | The quiet voice check accepts extra voices left behind by the workload                                  | apps/stress/src/scenarios/kiosk/scenario.ts:101 (checkpoint) |     1 |     1 | medium   |
| D5  | Hourly drift checks always sample the first show.                                                       | apps/stress/src/scenarios/kiosk/scenario.ts:99 (checkpoint)  |     2 |     1 | medium   |
| D6  | Checking the same run twice creates false drift failures.                                               | apps/stress/src/scenarios/kiosk/scenario.ts:159 (check)      |     2 |     1 | low      |
| D7  | The fixed tile inset collapses cells on a small canvas.                                                 | apps/stress/src/scenarios/kiosk/view.ts:18 (draw)            |     2 |     2 | low      |
| D8  | The outgoing show starts fading one frame before the incoming show.                                     | apps/stress/src/scenarios/kiosk/scenario.ts:49 (show)        |     3 |     1 | medium   |
| D9  | Bursts begin one simulated frame before their scheduled start                                           | apps/stress/src/scenarios/kiosk/scenario.ts:125 (step)       |     4 |     3 | low      |
| D10 | Hourly drift checks run inside the timed kiosk step, so their cost is charged to the step benchmark     | apps/stress/src/scenarios/kiosk/scenario.ts:129 (step)       |     4 |     3 | medium   |
| D11 | Pausing across a wall swap separates the outgoing show's fade from the incoming show's start            | apps/stress/src/scenarios/kiosk/scenario.ts:53 (show)        |     8 |     1 | medium   |
| D12 | The wall drift check skips the output of the measured bulk read, so errors in that output go unreported | apps/stress/src/scenarios/kiosk/scenario.ts:83 (drift)       |     8 |     2 | medium   |
