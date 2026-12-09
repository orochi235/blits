# core.geometry.turns: saturation

Repeated blind reviews of the area `core.geometry.turns` (6 files, 950 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.33. `skulkr scour report core.geometry.turns` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.29 |    $0.02 |     2.5 |
|   2 | codex  |       12 |   2 |       15 |   5 |  10 |       15.6 |    0.6 |     4.0% | $0.32 |    $0.04 |     2.8 |
|   3 | codex  |        9 |   1 |       16 |   5 |   4 |       18.1 |    2.1 |     8.2% | $0.21 |    $0.05 |     1.9 |
|   4 | codex  |        3 |   1 |       17 |   6 |   4 |       20.4 |    3.4 |    11.2% | $0.35 |    $0.07 |     2.7 |
|   5 | codex  |        2 |   0 |       17 |   5 |   5 |       19.0 |    2.0 |     8.5% | $0.39 |    $0.09 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         5 |       17 |        5.0 |    2.0 |     8.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                          | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Small nonzero y scales can lose nearly all their shear in a matrix round trip                      | src/values/geometry/affine.ts:140 (partsOf)    |     1 |     3 | low      |
| D2  | Replotting a shorter list can leave a newly placed subject out of the grid                         | src/values/geometry/grid.ts:48 (Grid.put)      |     1 |     1 | medium   |
| D3  | The grid and direct probes disagree when the plotted span overflows                                | src/values/geometry/grid.ts:88 (Grid.build)    |     1 |     2 | low      |
| D4  | Ring cell bounds omit a subject accepted by the distance test                                      | src/values/geometry/grid.ts:215 (Grid.ring)    |     1 |     3 | low      |
| D5  | The indexed query can disagree with inside at a rounded ball edge                                  | src/values/geometry/grid.ts:173 (Grid.query)   |     1 |     1 | low      |
| D6  | A tween can flip both scales between two ordinary rotations                                        | src/values/geometry/parts.ts:129 (nearer)      |     1 |     4 | medium   |
| D7  | An exact half-turn tween rotates opposite to affine lerp                                           | src/values/geometry/parts.ts:120 (nearer)      |     1 |     3 | medium   |
| D8  | A flattened affine transform can swallow a supplied velocity                                       | src/values/geometry/parts.ts:77 (partsRate)    |     1 |     3 | medium   |
| D9  | An affine tween can pick up another motion's endpoints during easing                               | src/values/geometry/parts.ts:174 (closedParts) |     1 |     3 | medium   |
| D10 | A tiny nonzero x scale makes affine motion's angular rate NaN                                      | src/values/geometry/parts.ts:72 (partsRate)    |     1 |     2 | low      |
| D11 | Opposite angles with unequal weights can change direction when role members are reordered          | src/values/geometry/turns.ts:85 (meanTurn)     |     1 |     5 | medium   |
| D12 | Reducing a large finite angle can drop its fractional turn                                         | src/values/geometry/turns.ts:7 (shortWay)      |     1 |     2 | low      |
| D13 | Carrying velocity treats a transition to infinity as a stationary sample                           | src/values/geometry/nearly.ts:3 (nearly)       |     1 |     2 | low      |
| D14 | A finite angle can wrap to infinity when its turn is very small.                                   | src/values/geometry/turns.ts:7 (shortWay)      |     2 |     1 | low      |
| D15 | A query with a large finite radius can admit points outside that radius.                           | src/values/geometry/grid.ts:191 (Grid.query)   |     2 |     1 | low      |
| D16 | An unbounded query can include a subject placed at a nonfinite position by put.                    | src/values/geometry/grid.ts:195 (query)        |     3 |     1 | low      |
| D17 | The affine docs promise a scale flip for mirrored starts, but those starts still tween by rotating | src/values/geometry/affine.ts:68 (affine)      |     4 |     2 | low      |
