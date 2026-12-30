# apps.playground.blits.presets.index: saturation

Repeated blind reviews of the area `apps.playground.blits.presets.index` (10 files, 596 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.30. `skulkr ledger report apps.playground.blits.presets.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.27 |    $0.09 |     1.5 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.27 |    $0.13 |     1.6 |
|   3 | codex  |        5 |   3 |        6 |   4 |   0 |       10.0 |    4.0 |    30.0% | $0.26 |    $0.13 |     1.6 |
|   4 | codex  |        2 |   0 |        6 |   4 |   0 |       10.5 |    4.5 |    29.8% | $0.22 |    $0.17 |     1.4 |
|   5 | codex  |        3 |   1 |        6 |   4 |   0 |       10.8 |    4.8 |    28.6% | $0.25 |    $0.21 |     1.6 |
|   6 | codex  |        2 |   1 |        7 |   5 |   0 |       15.3 |    8.3 |    35.0% | $0.28 |    $0.22 |     1.7 |
|   7 | codex  |        1 |   0 |        7 |   5 |   0 |       15.6 |    8.6 |    35.5% | $0.34 |    $0.27 |     1.7 |
|   8 | codex  |        0 |   0 |        7 |   5 |   0 |       15.8 |    8.8 |    35.9% | $0.16 |    $0.29 |     1.1 |
|   9 | codex  |        1 |   1 |        8 |   6 |   0 |       21.3 |   13.3 |    40.8% | $0.32 |    $0.29 |     2.5 |
|  10 | codex  |        1 |   1 |        9 |   7 |   0 |       27.9 |   18.9 |    45.0% | $0.29 |    $0.29 |     2.1 |
|  11 | codex  |        1 |   1 |       10 |   8 |   0 |       35.5 |   25.5 |    48.6% | $0.24 |    $0.29 |     1.7 |
|  12 | codex  |        1 |   0 |       10 |   8 |   0 |       35.7 |   25.7 |    48.7% | $0.31 |    $0.32 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         7 |        4 |        9.1 |    5.1 |    90.0% |       – |
| all sources | Chao2     |        12 |       10 |       12.0 |   25.7 |    48.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                                                                 | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Bounded glow's shimmer flashes when playback loops                                                         | apps/playground/src/blits/presets/bounded-glow.ts:7 (c)                               |     1 |     3 | medium   |
| D2  | Logo's rainbow jumps in hue when playback loops                                                            | apps/playground/src/blits/presets/logo.ts:90 (c)                                      |     1 |     5 | medium   |
| D3  | Marks and hits shows a false opacity contribution for the event counter                                    | apps/playground/src/blits/presets/marks-hits.ts:109 (c)                               |     1 |     1 | low      |
| D4  | The anchors preset’s earliest-end example starts 100 ms after the winning voice ends.                      | apps/playground/src/blits/presets/anchors.ts:64 (c)                                   |     2 |     1 | low      |
| D5  | The logo rainbow changes hue abruptly as hover fades in or out.                                            | apps/playground/src/blits/presets/logo.ts:87 (logo composition)                       |     3 |     5 | medium   |
| D6  | The bounded glow tint snaps on and off inside its eased radius.                                            | apps/playground/src/blits/presets/bounded-glow.ts:42 (bounded glow composition)       |     3 |     1 | low      |
| D7  | The freeze handover drops the rise color abruptly during its fade.                                         | apps/playground/src/blits/presets/freeze-handover.ts:28 (freeze handover composition) |     3 |     1 | low      |
| D8  | The logo halo omits the rail's hue shift.                                                                  | apps/playground/src/blits/presets/logo.ts:108 (halo voice)                            |     5 |     2 | low      |
| D9  | The blend preset applies its full tint on the first nonzero frame of a 300 ms fade instead of easing it in | apps/playground/src/blits/presets/blend.ts:11 (stop)                                  |     6 |     1 | low      |
| D10 | The backward preset clips the forward row at the peak of its sweep                                         | apps/playground/src/blits/presets/backward.ts:20 (sweep)                              |     9 |     1 | low      |
| D11 | The logo rainbow lags behind hover changes while the rail switches immediately, so the two are out of step | apps/playground/src/blits/presets/logo.ts:87 (logo composition)                       |    10 |     1 | low      |
| D12 | The backward preset's "from the middle" sweep starts at a pass boundary instead of mid-pass                | apps/playground/src/blits/presets/backward.ts:35 (backward composition)               |    11 |     1 | low      |
