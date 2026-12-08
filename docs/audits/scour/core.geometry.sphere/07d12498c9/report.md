# core.geometry.sphere: saturation

Repeated blind reviews of the area `core.geometry.sphere` (2 files, 447 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). No new defect is expected. `skulkr scour report core.geometry.sphere` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.12 |    $0.03 |     1.0 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.14 |    $0.06 |     1.1 |
|   3 | codex  |        3 |   0 |        4 |   1 |   0 |        4.0 |    0.0 |     0.0% | $0.15 |    $0.10 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        4 |        4.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         3 |        4 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                            | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Half-turn quaternion interpolation depends on the sign of the input                    | src/values/geometry/rotation.ts:83 (slerp)       |     1 |     3 | medium   |
| D2  | An infinite full turn makes ordinary angle interpolation NaN                           | src/values/geometry/rotation.ts:48 (angle)       |     1 |     3 | low      |
| D3  | A quaternion tween's easing can overwrite its active stretch by reading another motion | src/values/geometry/sphere.ts:281 (closedSphere) |     1 |     3 | medium   |
| D4  | Half-turn angle keyframes and tweens travel in opposite directions                     | src/values/geometry/rotation.ts:54 (angle)       |     1 |     1 | medium   |
