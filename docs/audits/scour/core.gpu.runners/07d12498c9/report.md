# core.gpu.runners: saturation

Repeated blind reviews of the area `core.gpu.runners` (4 files, 270 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report core.gpu.runners` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.37 |    $0.06 |     1.7 |
|   2 | codex  |        7 |   5 |       11 |   9 |   2 |       21.1 |   10.1 |    47.9% | $0.36 |    $0.07 |     2.7 |
|   3 | codex  |        5 |   1 |       12 |   8 |   2 |       22.7 |   10.7 |    35.6% | $0.18 |    $0.08 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       12 |       22.7 |   10.7 |    35.6% |       – |
| all sources | Chao2     |         3 |       12 |        3.0 |   10.7 |    35.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                            | where                                      | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------|--------------------------------------------|------:|------:|----------|
| D1  | Keyframe packing can reverse the direction of a near-half-turn angle segment                      | src/gpu/runners/keys-pack.ts:60 (keysPack) |     1 |     1 | medium   |
| D2  | A large piecewise-linear easing throws while packing a keys patch                                 | src/gpu/runners/keys-pack.ts:53 (keysPack) |     1 |     2 | low      |
| D3  | Stock runner caches retain generated code for every mix layout ever used                          | src/gpu/runners/keys.ts:74 (keysRunner)    |     1 |     3 | medium   |
| D4  | Large keys patches can round a curve offset to the wrong float in the buffer                      | src/gpu/runners/keys-pack.ts:52 (keysPack) |     1 |     1 | low      |
| D5  | A nearly critically damped spring can pack identical overdamped roots                             | src/gpu/runners/motion.ts:73 (motionPack)  |     1 |     3 | low      |
| D6  | Rounding a wave's start phase can flip its initial square-wave value                              | src/gpu/runners/wave.ts:36 (wavePack)      |     1 |     2 | low      |
| D7  | A short keyframe ramp can be lost when its stop phases round to the same float                    | src/gpu/runners/keys-pack.ts:60 (keysPack) |     2 |     1 | low      |
| D8  | Equivalent vector kits make stock keyframe interpolation fall back to the CPU                     | src/gpu/runners/keys-pack.ts:34 (keysPack) |     2 |     1 | medium   |
| D9  | A stock tween from another copy of the same release loses GPU eligibility                         | src/gpu/runners/motion.ts:69 (motionPack)  |     2 |     1 | low      |
| D10 | Large cycle counts erase a wave's starting phase on the GPU                                       | src/gpu/runners/wave.ts:20 (runnerFor)     |     2 |     1 | low      |
| D11 | Packing can overflow finite values before a weight scales them down                               | src/gpu/runners/keys-pack.ts:60 (keysPack) |     2 |     1 | low      |
| D12 | Rounding a stop phase during packing can make a sharp keyframe transition occur early on the GPU. | src/gpu/runners/keys-pack.ts:60 (keysPack) |     3 |     1 | low      |
