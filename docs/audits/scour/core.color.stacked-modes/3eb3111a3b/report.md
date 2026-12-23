# core.color.stacked-modes: saturation

Repeated blind reviews of the area `core.color.stacked-modes` (4 files, 932 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D27 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr scour report core.color.stacked-modes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.28 |    $0.09 |     3.1 |
|   2 | codex  |        2 |   2 |        5 |   5 |   0 |       10.0 |    5.0 |    66.7% | $0.19 |    $0.09 |     3.4 |
|   3 | codex  |        3 |   1 |        6 |   4 |   2 |        8.7 |    2.7 |    33.3% | $0.26 |    $0.12 |     3.3 |
|   4 | codex  |        2 |   1 |        8 |   6 |   2 |       14.8 |    6.8 |    49.1% | $0.23 |    $0.12 |     1.3 |
|   5 | codex  |        4 |   3 |       11 |   8 |   3 |       19.5 |    8.5 |    48.1% | $0.26 |    $0.11 |     1.4 |
|   6 | codex  |        2 |   1 |       12 |   9 |   2 |       28.9 |   16.9 |    51.7% | $0.23 |    $0.12 |     1.6 |
|   7 | codex  |        3 |   0 |       12 |   7 |   4 |       17.3 |    5.3 |    30.9% | $0.25 |    $0.14 |     1.6 |
|   8 | codex  |        3 |   1 |       13 |   7 |   5 |       17.3 |    4.3 |    26.4% | $0.23 |    $0.15 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        7 |        8.2 |    1.2 |    14.3% |       – |
| all sources | Chao2     |        14 |       29 |        8.0 |    6.7 |    18.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|-------------------------------------------------------------------------------|------:|------:|----------|
| D1  | CSS collapses ordered layers that cancel when applied separately                      | src/values/color/stacked-modes.ts:188 (stackCss)                              |     – |     0 | medium   |
| D2  | Hard Mix turns an opaque white layer over black red                                   | src/values/color/stack-blends.ts:139 (STACKED.hardMix)                        |     – |     0 | medium   |
| D3  | Stacked color silently loses layer capacity across package copies                     | src/values/color/stacked-modes.ts:32 (capacities)                             |     – |     0 | medium   |
| D4  | Very small positive coverages store NaN as the layer color                            | src/values/color/oklab.ts:75 (clippedOf)                                      |     – |     0 | low      |
| D5  | A free blend pose changes color when folded by a mode with the opposite encoding      | src/values/color/blend-modes.ts:145 (foldInto)                                |     – |     0 | low      |
| D6  | An opacity that rounds to zero occupies an ordered layer slot                         | src/values/color/stacked-modes.ts:87 (layOn)                                  |     – |     0 | low      |
| D7  | An impossible layer capacity is accepted and can exhaust memory.                      | src/values/color/stacked-modes.ts:237 (rule)                                  |     – |     0 | low      |
| D8  | A malformed stack count can hang public color readers.                                | src/values/color/stacked-modes.ts:40 (stackOf)                                |     – |     0 | low      |
| D9  | Interpolating an additive pose with itself can halve its light output.                | src/values/color/blend-modes.ts:214 (blending.lerp)                           |     4 |     2 | medium   |
| D10 | Converting between ordered and commuting blends silently drops the color              | src/values/color/stacked-modes.ts:83 (layOn)                                  |     – |     0 | medium   |
| D11 | Additive headroom above 1 makes a screen fold turn bright layers black                | src/values/color/blend-modes.ts:147 (foldInto)                                |     – |     0 | medium   |
| D12 | Clipping a fully saturated blue layer turns it black under hard mix over black        | src/values/color/oklab.ts:83 (clippedOf)                                      |     – |     0 | medium   |
| D13 | A commuting blend reads an ordered pose's first-layer green channel as coverage       | src/values/color/blend-modes.ts:141 (foldInto)                                |     – |     0 | low      |
| D14 | Luminosity desaturates a saturated blue more than the gamut requires                  | src/values/color/stack-blends.ts:81 (put)                                     |     – |     0 | low      |
| D15 | A multiply fade changes depending on how the neutral endpoint was produced.           | src/values/color/blend-modes.ts:245 (blending)                                |     1 |     2 | medium   |
| D16 | A three-voice ordered role clips its color before all members are blended.            | src/values/color/stacked-modes.ts:157 (stacking)                              |     1 |     1 | medium   |
| D17 | Starting ordered keys from the current pose can flash on the first moving frame.      | src/values/color/stacked-modes.ts:154 (stacking)                              |     1 |     2 | medium   |
| D18 | Folded ink poses lose coverage and chroma when reused in a blend.                     | src/values/color/blend-modes.ts:157 (foldInto)                                |     2 |     1 | medium   |
| D19 | Zero-weight commuting blends become opaque when reused as ordered layers.             | src/values/color/blend-modes.ts:159 (foldInto)                                |     2 |     1 | medium   |
| D20 | Ordered color keyframe interpolation discards easing overshoot.                       | src/values/color/stacked-modes.ts:156 (stacking)                              |     3 |     1 | medium   |
| D21 | The pin light description gives the wrong threshold for light layers                  | src/values/color/stack-rules.ts:113 (pinLight)                                |     – |     0 | low      |
| D22 | The color dodge description promises white over a black base                          | src/values/color/stack-rules.ts:41 (colorDodge)                               |     – |     0 | low      |
| D23 | The color burn description promises black over a white base                           | src/values/color/stack-rules.ts:50 (colorBurn)                                |     – |     0 | low      |
| D24 | Norm overflows or underflows for finite inputs with large powers                      | src/values/color/extremes.ts:78 (norm)                                        |     – |     0 | medium   |
| D25 | A large top bound can round away fully weighted min values.                           | src/values/color/extremes.ts:38 (min)                                         |     – |     0 | low      |
| D26 | A quiet norm voice is lost when two louder voices cancel in the merge                 | src/values/color/extremes.ts:79 (norm.merge)                                  |     – |     0 | medium   |
| D27 | Refolding a summed ink pose loses its displayed chroma                                | src/values/color/blend-modes.ts:191 (inkColor)                                |     4 |     5 | medium   |
| D28 | Changing a reused bounds tuple splits an extreme channel's bounds from its arithmetic | src/values/color/extremes.ts:48 (min), src/values/color/extremes.ts:95 (norm) |     5 |     1 | low      |
| D29 | Interpolating an ordered stack at its exact endpoint discards layers                  | src/values/color/stacked-modes.ts:172 (stacking)                              |     5 |     1 | medium   |
| D30 | A one-member role can consume multiple ordered layer slots                            | src/values/color/stacked-modes.ts:92 (layOn)                                  |     5 |     2 | medium   |
| D31 | An additive key with headroom changes the other key's opacity at the endpoint         | src/values/color/blend-modes.ts:251 (blending)                                |     6 |     2 | medium   |
| D32 | Ordered blend rules typecheck as scalar mix channels                                  | src/values/color/stacked-modes.ts:278 (rule)                                  |     8 |     1 | medium   |
