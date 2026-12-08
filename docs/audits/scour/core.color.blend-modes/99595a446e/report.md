# core.color.blend-modes: saturation

Repeated blind reviews of the area `core.color.blend-modes` (5 files, 904 lines) at the frozen commit
`99595a446e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.66). The next defect should cost about $0.41. `skulkr scour report core.color.blend-modes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.15 |    $0.02 |     1.4 |
|   2 | codex  |        9 |   4 |       11 |   6 |   5 |       12.8 |    1.8 |    14.1% | $0.19 |    $0.03 |     1.7 |
|   3 | codex  |        6 |   0 |       11 |   3 |   5 |       11.6 |    0.6 |     5.1% | $0.17 |    $0.05 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       11 |       11.6 |    0.6 |     5.1% |       – |
| all sources | Chao2     |         3 |       11 |        3.0 |    0.6 |     5.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                  | first | codex | severity |
|-----|----------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | Norm overflows or underflows for finite inputs with large powers                 | src/values/color/extremes.ts:78 (norm)                 |     1 |     3 | medium   |
| D2  | CSS collapses ordered layers that cancel when applied separately                 | src/values/color/stacked-modes.ts:188 (stackCss)       |     1 |     2 | medium   |
| D3  | Hard Mix turns an opaque white layer over black red                              | src/values/color/stack-blends.ts:139 (STACKED.hardMix) |     1 |     3 | medium   |
| D4  | Stacked color silently loses layer capacity across package copies                | src/values/color/stacked-modes.ts:32 (capacities)      |     1 |     2 | medium   |
| D5  | Very small positive coverages store NaN as the layer color                       | src/values/color/oklab.ts:75 (clippedOf)               |     1 |     3 | low      |
| D6  | A free blend pose changes color when folded by a mode with the opposite encoding | src/values/color/blend-modes.ts:145 (foldInto)         |     1 |     1 | low      |
| D7  | An opacity that rounds to zero occupies an ordered layer slot                    | src/values/color/stacked-modes.ts:87 (layOn)           |     1 |     2 | low      |
| D8  | A large top bound can round away fully weighted min values.                      | src/values/color/extremes.ts:38 (min)                  |     2 |     2 | low      |
| D9  | An impossible layer capacity is accepted and can exhaust memory.                 | src/values/color/stacked-modes.ts:237 (rule)           |     2 |     2 | low      |
| D10 | A malformed stack count can hang public color readers.                           | src/values/color/stacked-modes.ts:40 (stackOf)         |     2 |     1 | low      |
| D11 | Interpolating an additive pose with itself can halve its light output.           | src/values/color/blend-modes.ts:214 (blending.lerp)    |     2 |     1 | low      |
