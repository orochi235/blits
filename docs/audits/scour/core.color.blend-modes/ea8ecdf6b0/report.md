# core.color.blend-modes: saturation

Repeated blind reviews of the area `core.color.blend-modes` (3 files, 841 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D42 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.34. `skulkr ledger report core.color.blend-modes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.32 |    $0.32 |     3.1 |
|   2 | codex  |        2 |   1 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.28 |    $0.30 |     2.4 |
|   3 | codex  |        1 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    33.3% | $0.32 |    $0.31 |     2.5 |
|   4 | codex  |        4 |   4 |        7 |   6 |   1 |       12.6 |    5.6 |    67.5% | $0.43 |    $0.19 |     3.5 |
|   5 | codex  |        2 |   2 |        9 |   8 |   1 |       20.2 |   11.2 |    75.3% | $0.34 |    $0.19 |     2.4 |
|   6 | codex  |        3 |   2 |       11 |   9 |   2 |       27.9 |   16.9 |    63.6% | $0.29 |    $0.18 |     2.2 |
|   7 | codex  |        3 |   0 |       11 |   7 |   3 |       18.0 |    7.0 |    38.3% | $0.28 |    $0.21 |     3.5 |
|   8 | codex  |        3 |   2 |       13 |   9 |   3 |       24.8 |   11.8 |    43.2% | $0.31 |    $0.20 |     3.4 |
|   9 | codex  |        3 |   0 |       13 |   8 |   3 |       22.5 |    9.5 |    33.2% | $0.37 |    $0.23 |     4.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        29 |       46 |       61.6 |   15.6 |    24.1% |       – |
| all sources | Chao2     |        29 |       46 |        9.0 |   15.6 |    24.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                                         | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------|------:|------:|----------|
| D1  | CSS collapses ordered layers that cancel when applied separately                                                       | src/values/color/stacked-modes.ts:188 (stackCss)                              |     – |     0 | medium   |
| D2  | Stacked color silently loses layer capacity across package copies                                                      | src/values/color/stacked-modes.ts:32 (capacities)                             |     – |     0 | medium   |
| D3  | A free blend pose changes color when folded by a mode with the opposite encoding                                       | src/values/color/blend-modes.ts:145 (foldInto)                                |     – |     0 | low      |
| D4  | An opacity that rounds to zero occupies an ordered layer slot                                                          | src/values/color/stacked-modes.ts:87 (layOn)                                  |     – |     0 | low      |
| D5  | An impossible layer capacity is accepted and can exhaust memory.                                                       | src/values/color/stacked-modes.ts:237 (rule)                                  |     – |     0 | low      |
| D6  | A malformed stack count can hang public color readers.                                                                 | src/values/color/stacked-modes.ts:40 (stackOf)                                |     – |     0 | low      |
| D7  | Interpolating an additive pose with itself can halve its light output.                                                 | src/values/color/blend-modes.ts:214 (blending.lerp)                           |     – |     0 | medium   |
| D8  | Converting between ordered and commuting blends silently drops the color                                               | src/values/color/stacked-modes.ts:83 (layOn)                                  |     – |     0 | medium   |
| D9  | Additive headroom above 1 makes a screen fold turn bright layers black                                                 | src/values/color/blend-modes.ts:147 (foldInto)                                |     – |     0 | medium   |
| D10 | A commuting blend reads an ordered pose's first-layer green channel as coverage                                        | src/values/color/blend-modes.ts:141 (foldInto)                                |     – |     0 | low      |
| D11 | A multiply fade changes depending on how the neutral endpoint was produced.                                            | src/values/color/blend-modes.ts:245 (blending)                                |     – |     0 | medium   |
| D12 | A three-voice ordered role clips its color before all members are blended.                                             | src/values/color/stacked-modes.ts:157 (stacking)                              |     – |     0 | medium   |
| D13 | Starting ordered keys from the current pose can flash on the first moving frame.                                       | src/values/color/stacked-modes.ts:154 (stacking)                              |     – |     0 | medium   |
| D14 | Folded ink poses lose coverage and chroma when reused in a blend.                                                      | src/values/color/blend-modes.ts:157 (foldInto)                                |     – |     0 | medium   |
| D15 | Zero-weight commuting blends become opaque when reused as ordered layers.                                              | src/values/color/blend-modes.ts:159 (foldInto)                                |     – |     0 | medium   |
| D16 | Ordered color keyframe interpolation discards easing overshoot.                                                        | src/values/color/stacked-modes.ts:156 (stacking)                              |     – |     0 | medium   |
| D17 | Norm overflows or underflows for finite inputs with large powers                                                       | src/values/color/extremes.ts:78 (norm)                                        |     – |     0 | medium   |
| D18 | A large top bound can round away fully weighted min values.                                                            | src/values/color/extremes.ts:38 (min)                                         |     – |     0 | low      |
| D19 | A quiet norm voice is lost when two louder voices cancel in the merge                                                  | src/values/color/extremes.ts:79 (norm.merge)                                  |     – |     0 | medium   |
| D20 | Refolding a summed ink pose loses its displayed chroma                                                                 | src/values/color/blend-modes.ts:191 (inkColor)                                |     – |     0 | medium   |
| D21 | Changing a reused bounds tuple splits an extreme channel's bounds from its arithmetic                                  | src/values/color/extremes.ts:48 (min), src/values/color/extremes.ts:95 (norm) |     – |     0 | low      |
| D22 | Interpolating an ordered stack at its exact endpoint discards layers                                                   | src/values/color/stacked-modes.ts:172 (stacking)                              |     – |     0 | medium   |
| D23 | A one-member role can consume multiple ordered layer slots                                                             | src/values/color/stacked-modes.ts:92 (layOn)                                  |     – |     0 | medium   |
| D24 | An additive key with headroom changes the other key's opacity at the endpoint                                          | src/values/color/blend-modes.ts:251 (blending)                                |     – |     0 | medium   |
| D25 | Ordered blend rules typecheck as scalar mix channels                                                                   | src/values/color/stacked-modes.ts:278 (rule)                                  |     – |     0 | medium   |
| D26 | Copying a valid ordered rule with object spread throws                                                                 | src/values/color/stacked-modes.ts:308 (rule)                                  |     – |     0 | medium   |
| D27 | An additive fade to transparency becomes opaque black when reused in a multiply layer                                  | src/values/color/blend-modes.ts:217 (additiveLayer)                           |     – |     0 | medium   |
| D28 | Replacing an ordered rule's interpolation also disables the first-member role collapse                                 | src/values/color/stacked-modes.ts:162 (orderedRole)                           |     – |     0 | medium   |
| D29 | The default minimum silently caps clip radii and speed limits at 1                                                     | src/values/color/extremes.ts:55 (min)                                         |     – |     0 | medium   |
| D30 | Norm merge can erase a tenth-strength contribution when two full-strength voices cancel                                | src/values/color/extremes.ts:105 (norm merge)                                 |     – |     0 | medium   |
| D31 | Interpolating with additive headroom turns a translucent endpoint opaque until the last sample                         | src/values/color/blend-modes.ts:217 (additiveLayer)                           |     – |     0 | medium   |
| D32 | Screening with opaque white can leave an axis below the hard-mix threshold                                             | src/values/color/blend-modes.ts:77 (screened)                                 |     – |     0 | medium   |
| D33 | Ordered stack capacity documentation undercounts layers when a voice reuses a pose                                     | src/values/color/stacked-modes.ts:20 (StackOptions)                           |     – |     0 | low      |
| D34 | Ordered color motion loses launch velocity near full coverage                                                          | src/values/color/stacked-modes.ts:161 (prepareStackMotion)                    |     1 |     2 | low      |
| D35 | Folding a traveled (interpolated) additive layer erases its coverage, so the folded pose is wrong when reused          | src/values/color/blend-modes.ts:200 (foldInto)                                |     2 |     1 | medium   |
| D36 | Interpolating identical additive keys can leave white channels just below full, so a following hard mix turns them off | src/values/color/blend-modes.ts:231 (additiveLayer)                           |     3 |     2 | medium   |
| D37 | CSS loses additive headroom on partially covered traveled layers                                                       | src/values/color/blend-modes.ts:360 (blendCss)                                |     4 |     1 | medium   |
| D38 | Straight blend travel picks up color from a fully transparent averaged pose                                            | src/values/color/blend-modes.ts:213 (asColor)                                 |     4 |     1 | medium   |
| D39 | Norm can leave a large residual when equal-strength voices cancel exactly                                              | src/values/color/extremes.ts:110 (norm)                                       |     4 |     3 | medium   |
| D40 | A stationary packed motion replaces a multilayer stack with one averaged layer                                         | src/values/color/stacked-modes.ts:145 (prepareStackMotion)                    |     4 |     1 | medium   |
| D41 | Ordered roles keep using the stock interpolation after a custom lerp is installed                                      | src/values/color/stacked-modes.ts:197 (orderedRole)                           |     5 |     1 | medium   |
| D42 | A custom ordered-role lerp can restore multiple layers to a single role                                                | src/values/color/stacked-modes.ts:198 (orderedRole)                           |     5 |     5 | medium   |
| D43 | In-place free blending treats a raw OKLab accumulator as folded linear RGB, giving a wrong color                       | src/values/color/blend-modes.ts:184 (foldInto)                                |     6 |     1 | low      |
| D44 | In-place ordered blending corrupts a raw OKLab accumulator                                                             | src/values/color/stacked-modes.ts:92 (layOn)                                  |     6 |     1 | low      |
| D45 | Negative coverage can turn a blank color into a full-strength blend layer                                              | src/values/color/blend-modes.ts:76 (tagged)                                   |     8 |     2 | medium   |
| D46 | Modified extreme channels still pass stock patch compatibility checks                                                  | src/values/color/extremes.ts:33 (noteExtreme)                                 |     8 |     1 | medium   |
