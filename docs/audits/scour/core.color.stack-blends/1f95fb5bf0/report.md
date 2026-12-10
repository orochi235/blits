# core.color.stack-blends: saturation

Repeated blind reviews of the area `core.color.stack-blends` (2 files, 350 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.24. `skulkr scour report core.color.stack-blends` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        2 |   2 |   0 |          – |      – |        – | $0.20 |    $0.10 |     2.2 |
|   2 | codex  |        1 |   1 |        3 |   3 |   0 |        4.5 |    1.5 |    50.0% | $0.14 |    $0.11 |     2.0 |
|   3 | codex  |        1 |   0 |        3 |   2 |   1 |        3.3 |    0.3 |    33.3% | $0.23 |    $0.19 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        3 |        3.4 |    0.4 |    41.7% |       – |
| all sources | Chao2     |         6 |        3 |        3.0 |    0.4 |    41.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                  | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | Hard Mix turns an opaque white layer over black red                                                 | src/values/color/stack-blends.ts:139 (STACKED.hardMix) |     1 |     1 | medium   |
| D2  | Very small positive coverages store NaN as the layer color                                          | src/values/color/oklab.ts:75 (clippedOf)               |     – |     0 | low      |
| D3  | Clipping a fully saturated blue layer turns it black under hard mix over black                      | src/values/color/oklab.ts:83 (clippedOf)               |     – |     0 | medium   |
| D4  | Luminosity desaturates a saturated blue more than the gamut requires                                | src/values/color/stack-blends.ts:81 (put)              |     – |     0 | low      |
| D5  | A fading blue layer can cause a bright green flash in a vivid-light stack near the end of the fade. | src/values/color/oklab.ts:90 (clippedOf)               |     1 |     1 | low      |
| D6  | Hard Mix turns a partially faded layer white over black before the fade completes.                  | src/values/color/oklab.ts:86 (clippedOf)               |     2 |     2 | low      |
