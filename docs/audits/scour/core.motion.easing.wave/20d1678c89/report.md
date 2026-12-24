# core.motion.easing.wave: saturation

Repeated blind reviews of the area `core.motion.easing.wave` (1 file, 139 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.72). The next defect should cost about $0.21. `skulkr scour report core.motion.easing.wave` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.10 |    $0.02 |     0.8 |
|   2 | codex  |        3 |   2 |        7 |   6 |   1 |       10.8 |    3.8 |    56.3% | $0.16 |    $0.04 |     0.7 |
|   3 | codex  |        3 |   1 |        8 |   5 |   3 |       10.8 |    2.8 |    28.4% | $0.17 |    $0.05 |     1.0 |
|   4 | codex  |        2 |   0 |        8 |   4 |   3 |       10.0 |    2.0 |    20.5% | $0.15 |    $0.07 |     0.8 |
|   5 | codex  |        3 |   0 |        8 |   4 |   1 |       10.4 |    2.4 |    22.2% | $0.13 |    $0.09 |     0.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       10.4 |    2.4 |    22.2% |       – |
| all sources | Chao2     |         5 |        8 |        5.0 |    2.4 |    22.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                             | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | A numbered channel is declared as a string in the patch's writes                         | src/values/motion/easing/wave.ts:136 (wave)       |     1 |     1 | low      |
| D2  | A wave can write values outside a channel's numeric literal type                         | src/values/motion/easing/wave.ts:27 (WaveOptions) |     1 |     3 | low      |
| D3  | A copied wave can play against a different kit from the one cue checks                   | src/values/motion/easing/wave.ts:89 (planOf)      |     1 |     4 | medium   |
| D4  | A copied wave bypasses validation of its starting phase                                  | src/values/motion/easing/wave.ts:71 (planOf)      |     1 |     3 | low      |
| D5  | A wave for an output with no numeric channels accepts nonnumeric depths                  | src/values/motion/easing/wave.ts:26 (WaveOptions) |     1 |     1 | low      |
| D6  | A numeric depth supplied through a class getter is silently dropped                      | src/values/motion/easing/wave.ts:113 (wave)       |     2 |     2 | low      |
| D7  | Calling a copied wave's sampler without its receiver plays the original wave             | src/values/motion/easing/wave.ts:125 (at)         |     2 |     1 | low      |
| D8  | Editing a caller-owned kit after a wave is planned changes that wave's cue compatibility | src/values/motion/easing/wave.ts:136 (wave)       |     3 |     1 | medium   |
