# core.geometry.parts: saturation

Repeated blind reviews of the area `core.geometry.parts` (5 files, 838 lines) at the frozen commit
`866227c75b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.99). The next defect should cost about $0.30. `skulkr ledger report core.geometry.parts` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.35 |    $0.07 |     2.9 |
|   2 | codex  |        5 |   3 |        9 |   8 |   1 |       16.0 |    7.0 |    64.0% | $0.44 |    $0.09 |     4.1 |
|   3 | codex  |        5 |   0 |       10 |   6 |   3 |       14.0 |    4.0 |    26.7% | $0.27 |    $0.11 |     2.9 |
|   4 | codex  |        5 |   0 |       11 |   6 |   2 |       17.8 |    6.8 |    24.5% | $0.36 |    $0.13 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       26 |       26.8 |    0.8 |     4.7% |       – |
| all sources | Chao2     |        15 |       26 |        4.0 |    0.8 |     4.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Small nonzero y scales can lose nearly all their shear in a matrix round trip                                 | src/values/geometry/affine.ts:140 (partsOf)    |     – |     0 | low      |
| D2  | A tween can flip both scales between two ordinary rotations                                                   | src/values/geometry/parts.ts:129 (nearer)      |     – |     0 | medium   |
| D3  | An exact half-turn tween rotates opposite to affine lerp                                                      | src/values/geometry/parts.ts:120 (nearer)      |     – |     0 | medium   |
| D4  | A flattened affine transform can swallow a supplied velocity                                                  | src/values/geometry/parts.ts:77 (partsRate)    |     – |     0 | medium   |
| D5  | An affine tween can pick up another motion's endpoints during easing                                          | src/values/geometry/parts.ts:174 (closedParts) |     – |     0 | medium   |
| D6  | A tiny nonzero x scale makes affine motion's angular rate NaN                                                 | src/values/geometry/parts.ts:72 (partsRate)    |     – |     0 | low      |
| D7  | Opposite angles with unequal weights can change direction when role members are reordered                     | src/values/geometry/turns.ts:85 (meanTurn)     |     – |     0 | medium   |
| D8  | Reducing a large finite angle can drop its fractional turn                                                    | src/values/geometry/turns.ts:7 (shortWay)      |     – |     0 | low      |
| D9  | Carrying velocity treats a transition to infinity as a stationary sample                                      | src/values/geometry/nearly.ts:3 (nearly)       |     – |     0 | low      |
| D10 | A finite angle can wrap to infinity when its turn is very small.                                              | src/values/geometry/turns.ts:7 (shortWay)      |     – |     0 | low      |
| D11 | The affine docs promise a scale flip for mirrored starts, but those starts still tween by rotating            | src/values/geometry/affine.ts:68 (affine)      |     – |     0 | low      |
| D12 | Reordering the same heading alternatives can swing a role by more than 100 degrees                            | src/values/geometry/turns.ts:84 (meanTurn)     |     4 |     1 | medium   |
| D13 | Retargeting a spring after both scales overshoot makes it turn half a revolution                              | src/values/geometry/parts.ts:131 (nearer)      |     – |     0 | medium   |
| D14 | A nested read can replace a lane role's remaining vector members                                              | src/values/geometry/turns.ts:260 (turnFrom)    |     2 |     1 | medium   |
| D15 | A flattened affine restart invents spin from sideways motion of its y axis                                    | src/values/geometry/parts.ts:80 (partsRate)    |     – |     0 | medium   |
| D16 | A nested lane read overwrites a role interpolation's starting vector                                          | src/values/geometry/turns.ts:288 (turnToward)  |     – |     0 | medium   |
| D17 | Adding a full turn to one role member can swing the blended heading, though the member's heading is unchanged | src/values/geometry/turns.ts:68 (meanTurn)     |     3 |     1 | medium   |
| D18 | Affine drift applies its stop threshold to matrix entries instead of motion parts                             | src/values/geometry/affine.ts:14 (PARTS)       |     1 |     1 | medium   |
| D19 | Signed zeros in a collapsed matrix can add a half turn as it opens                                            | src/values/geometry/parts.ts:21 (parts)        |     – |     0 | medium   |
| D20 | A half-turn affine tween rotates opposite to lerp                                                             | src/values/geometry/parts.ts:132 (nearer)      |     1 |     1 | medium   |
| D21 | A live affine in a packed vector loses its form when another member keeps the vector moving                   | src/values/geometry/parts.ts:300 (formOfParts) |     1 |     1 | medium   |
| D22 | Same-handed affines bypass the documented nearest-form calculation                                            | src/values/geometry/parts.ts:142 (nearer)      |     1 |     4 | medium   |
| D23 | A target flattened along x can be rejected as the opposite hand                                               | src/values/geometry/parts.ts:311 (formOfParts) |     1 |     3 | medium   |
| D24 | An affine drift can report rest before it starts moving again                                                 | src/values/geometry/parts.ts:195 (solveParts)  |     2 |     2 | medium   |
| D25 | An affine spring invents a turn when growing from zero with only y-axis velocity                              | src/values/geometry/parts.ts:200 (solveParts)  |     2 |     2 | medium   |
| D26 | An affine tween loses its velocity at the backward end boundary                                               | src/values/geometry/parts.ts:254 (closedParts) |     2 |     3 | medium   |
