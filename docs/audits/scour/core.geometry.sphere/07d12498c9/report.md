# core.geometry.sphere: saturation

Repeated blind reviews of the area `core.geometry.sphere` (2 files, 447 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). The next defect should cost about $1.35. `skulkr scour report core.geometry.sphere` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.12 |    $0.03 |     1.0 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.14 |    $0.06 |     1.1 |
|   3 | codex  |        3 |   0 |        4 |   1 |   0 |        4.0 |    0.0 |     0.0% | $0.15 |    $0.10 |     1.1 |
|   4 | codex  |        2 |   2 |        6 |   3 |   0 |        8.3 |    2.3 |    18.8% | $0.30 |    $0.12 |     1.7 |
|   5 | codex  |        2 |   0 |        6 |   1 |   2 |        6.2 |    0.2 |     3.6% | $0.29 |    $0.17 |     1.6 |
|   6 | codex  |        1 |   0 |        6 |   1 |   1 |        6.0 |    0.0 |     4.8% | $0.27 |    $0.21 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         6 |        6 |        6.0 |    0.0 |     4.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Half-turn quaternion interpolation depends on the sign of the input                              | src/values/geometry/rotation.ts:83 (slerp)       |     1 |     3 | medium   |
| D2  | An infinite full turn makes ordinary angle interpolation NaN                                     | src/values/geometry/rotation.ts:48 (angle)       |     1 |     3 | low      |
| D3  | A quaternion tween's easing can overwrite its active stretch by reading another motion           | src/values/geometry/sphere.ts:281 (closedSphere) |     1 |     3 | medium   |
| D4  | Half-turn angle keyframes and tweens travel in opposite directions                               | src/values/geometry/rotation.ts:54 (angle)       |     1 |     1 | medium   |
| D5  | Normalizing the start quaternion can send a half-turn tween down the opposite arc from quat.lerp | src/values/geometry/sphere.ts:185 (place)        |     4 |     3 | medium   |
| D6  | A free-spinning quaternion spring can turn about the wrong axis                                  | src/values/geometry/sphere.ts:229 (placeSphere)  |     4 |     2 | medium   |
| D7  | Replotting a shorter list can leave a newly placed subject out of the grid                       | src/values/geometry/grid.ts:48 (Grid.put)        |     – |     0 | medium   |
| D8  | The grid and direct probes disagree when the plotted span overflows                              | src/values/geometry/grid.ts:88 (Grid.build)      |     – |     0 | low      |
| D9  | Ring cell bounds omit a subject accepted by the distance test                                    | src/values/geometry/grid.ts:215 (Grid.ring)      |     – |     0 | low      |
| D10 | The indexed query can disagree with inside at a rounded ball edge                                | src/values/geometry/grid.ts:173 (Grid.query)     |     – |     0 | low      |
| D11 | A query with a large finite radius can admit points outside that radius.                         | src/values/geometry/grid.ts:191 (Grid.query)     |     – |     0 | low      |
| D12 | An unbounded query can include a subject placed at a nonfinite position by put.                  | src/values/geometry/grid.ts:195 (query)          |     – |     0 | low      |
