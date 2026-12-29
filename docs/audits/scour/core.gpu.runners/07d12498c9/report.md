# core.gpu.runners: saturation

Repeated blind reviews of the area `core.gpu.runners` (5 files, 270 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.64, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.64. `skulkr ledger report core.gpu.runners` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.37 |    $0.06 |     1.7 |
|   2 | codex  |        7 |   5 |       11 |   9 |   2 |       21.1 |   10.1 |    47.9% | $0.36 |    $0.07 |     2.7 |
|   3 | codex  |        5 |   1 |       12 |   8 |   2 |       22.7 |   10.7 |    35.6% | $0.18 |    $0.08 |     1.5 |
|   4 | codex  |        4 |   3 |       14 |  10 |   2 |       32.8 |   18.8 |    44.1% | $0.47 |    $0.10 |     2.6 |
|   5 | codex  |        3 |   1 |       14 |   9 |   3 |       24.8 |   10.8 |    36.7% | $0.49 |    $0.13 |     3.5 |
|   6 | codex  |        3 |   1 |       15 |  10 |   2 |       35.8 |   20.8 |    40.3% | $0.49 |    $0.16 |     4.8 |
|   7 | codex  |        4 |   1 |       16 |  10 |   3 |       30.3 |   14.3 |    35.0% | $0.48 |    $0.18 |     3.0 |
|   8 | codex  |        3 |   0 |       16 |  10 |   2 |       37.9 |   21.9 |    35.0% | $0.38 |    $0.20 |     2.1 |
|   9 | codex  |        2 |   1 |       17 |  11 |   2 |       43.9 |   26.9 |    37.6% | $0.37 |    $0.21 |     3.1 |
|  10 | codex  |        2 |   1 |       18 |  12 |   2 |       50.4 |   32.4 |    39.9% | $0.36 |    $0.22 |     3.0 |
|  11 | codex  |        5 |   3 |       21 |  15 |   2 |       72.1 |   51.1 |    45.7% | $0.37 |    $0.21 |     3.1 |
|  12 | codex  |        3 |   1 |       22 |  15 |   3 |       56.4 |   34.4 |    42.6% | $0.37 |    $0.21 |     2.8 |
|  13 | codex  |        2 |   0 |       22 |  15 |   2 |       73.9 |   51.9 |    41.9% | $0.32 |    $0.23 |     2.3 |
|  14 | codex  |        2 |   0 |       22 |  15 |   2 |       74.2 |   52.2 |    40.8% | $0.35 |    $0.24 |     2.3 |
|  15 | codex  |        6 |   5 |       27 |  20 |   2 |      120.3 |   93.3 |    48.1% | $0.33 |    $0.21 |     2.3 |
|  16 | codex  |        3 |   0 |       27 |  17 |   5 |       54.1 |   27.1 |    37.2% | $0.26 |    $0.22 |     1.4 |
|  17 | codex  |        3 |   0 |       27 |  17 |   2 |       95.0 |   68.0 |    35.6% | $0.30 |    $0.23 |     1.8 |
|  18 | codex  |        4 |   0 |       27 |  17 |   2 |       95.2 |   68.2 |    33.5% | $0.28 |    $0.24 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.8 |    0.8 |     8.6% |       – |
| all sources | Chao2     |        18 |       27 |       18.0 |   68.2 |    33.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                | where                                         | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | Keyframe packing can reverse the direction of a near-half-turn angle segment                                                                          | src/gpu/runners/keys-pack.ts:60 (keysPack)    |     1 |     1 | medium   |
| D2  | A large piecewise-linear easing throws while packing a keys patch                                                                                     | src/gpu/runners/keys-pack.ts:53 (keysPack)    |     1 |     2 | low      |
| D3  | Stock runner caches retain generated code for every mix layout ever used                                                                              | src/gpu/runners/keys.ts:74 (keysRunner)       |     1 |     3 | medium   |
| D4  | Large keys patches can round a curve offset to the wrong float in the buffer                                                                          | src/gpu/runners/keys-pack.ts:52 (keysPack)    |     1 |     1 | low      |
| D5  | A nearly critically damped spring can pack identical overdamped roots                                                                                 | src/gpu/runners/motion.ts:73 (motionPack)     |     1 |     3 | low      |
| D6  | Rounding a wave's start phase can flip its initial square-wave value                                                                                  | src/gpu/runners/wave.ts:36 (wavePack)         |     1 |     2 | low      |
| D7  | A short keyframe ramp can be lost when its stop phases round to the same float                                                                        | src/gpu/runners/keys-pack.ts:60 (keysPack)    |     2 |     1 | low      |
| D8  | Equivalent vector kits make stock keyframe interpolation fall back to the CPU                                                                         | src/gpu/runners/keys-pack.ts:34 (keysPack)    |     2 |     1 | medium   |
| D9  | A stock tween from another copy of the same release loses GPU eligibility                                                                             | src/gpu/runners/motion.ts:69 (motionPack)     |     2 |     1 | low      |
| D10 | Large cycle counts erase a wave's starting phase on the GPU                                                                                           | src/gpu/runners/wave.ts:20 (runnerFor)        |     2 |     1 | low      |
| D11 | Packing can overflow finite values before a weight scales them down                                                                                   | src/gpu/runners/keys-pack.ts:60 (keysPack)    |     2 |     1 | low      |
| D12 | Rounding a stop phase during packing can make a sharp keyframe transition occur early on the GPU.                                                     | src/gpu/runners/keys-pack.ts:60 (keysPack)    |     3 |     1 | low      |
| D13 | Keyframe eligibility accepts a channel with a custom lerp, but the GPU shader always runs stock interpolation, so the custom lerp is silently ignored | src/gpu/runners/keys-pack.ts:28 (sameLerp)    |     4 |     4 | medium   |
| D14 | Square and saw waves with fractional cycle counts can evaluate on the wrong side of a discontinuity on the GPU                                        | src/gpu/runners/wave.ts:20 (runnerFor)        |     4 |    12 | medium   |
| D15 | Rounding knots while packing a piecewise-linear easing can merge distinct knots and move a sharp transition                                           | src/gpu/runners/keys-pack.ts:84 (keysPack)    |     4 |     1 | low      |
| D16 | The GPU track's angle interpolation can flip the direction of a weighted contribution before the segment reaches a half-turn                          | src/gpu/runners/keys.ts:44 (track)            |     5 |     3 | medium   |
| D17 | The motion runner cache keeps a generated entry for every distinct linear easing length it sees and never evicts them                                 | src/gpu/runners/motion.ts:27 (motionRunner)   |     6 |     3 | low      |
| D18 | A near-critically damped spring can jump at release even when its packed overdamped roots are distinct                                                | src/gpu/runners/motion.ts:73 (motionPack)     |     7 |     1 | low      |
| D19 | A keyframe segment can miss a step at its exact midpoint                                                                                              | src/gpu/runners/keys.ts:59 (track)            |     9 |     1 | medium   |
| D20 | A stepped angle can stay on the wrong side of the half-turn cut                                                                                       | src/gpu/runners/keys-pack.ts:128 (keysPack)   |    10 |     1 | low      |
| D21 | Closely spaced keyframes can change the slope of a GPU transition                                                                                     | src/gpu/runners/keys-pack.ts:112 (keysPack)   |    11 |     1 | low      |
| D22 | A track delayed until the last millisecond can start at the wrong value on the GPU                                                                    | src/gpu/runners/keys.ts:11 (blits_keys_shift) |    11 |     4 | low      |
| D23 | GPU ink interpolation can give a nearly neutral stop the wrong hue                                                                                    | src/gpu/runners/keys-pack.ts:138 (keysPack)   |    11 |     1 | low      |
| D24 | A motion held at an odd half-turn can fade toward the wrong side                                                                                      | src/gpu/runners/motion.ts:54 (motionPack)     |    12 |     1 | medium   |
| D25 | GPU square and saw waves can start on the wrong side of their discontinuity                                                                           | src/gpu/runners/wave.ts:49 (wavePack)         |    15 |     4 | medium   |
| D26 | A delayed Bézier keys segment can pass the precision check and visibly miss the CPU value                                                             | src/gpu/runners/key-clock.ts:87 (keyClock)    |    15 |     4 | medium   |
| D27 | The keys clock check misses errors on the extrapolated part of a linear easing                                                                        | src/gpu/runners/key-clock.ts:78 (keyClock)    |    15 |     4 | medium   |
| D28 | A continuous linear easing can be rejected because its header is mistaken for a jump                                                                  | src/gpu/runners/key-clock.ts:76 (keyClock)    |    15 |     1 | low      |
| D29 | Tween packing accepts continuous easing ramps whose clock rounding visibly changes the result                                                         | src/gpu/runners/motion.ts:89 (motionPack)     |    15 |     1 | low      |
