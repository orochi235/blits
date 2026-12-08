# apps.playground.widgets.FoldStamp: saturation

Repeated blind reviews of the area `apps.playground.widgets.FoldStamp` (8 files, 376 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $1.66. `skulkr scour report apps.playground.widgets.FoldStamp` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.13 |    $0.03 |     1.0 |
|   2 | codex  |        7 |   3 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.12 |    $0.04 |     1.4 |
|   3 | codex  |        6 |   1 |        8 |   3 |   1 |        9.0 |    1.0 |    13.2% | $0.14 |    $0.05 |     1.2 |
|   4 | codex  |        8 |   1 |        9 |   2 |   2 |        9.8 |    0.8 |     4.8% | $0.19 |    $0.06 |     1.9 |
|   5 | codex  |        6 |   0 |        9 |   1 |   3 |        9.1 |    0.1 |     1.3% | $0.16 |    $0.08 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |        9.1 |    0.1 |     1.3% |       – |
| all sources | Chao2     |         5 |        9 |        5.0 |    0.1 |     1.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                            | first | codex | severity |
|-----|----------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | The last-rule stamp ignores the selected voice weight                            | apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves) |     1 |     5 | medium   |
| D2  | The glowing stamp composites overlapping paths before applying additive blending | apps/playground/src/widgets/FoldStamp/stamp.ts:75 (stampSvg)     |     1 |     5 | medium   |
| D3  | The last-rule weight sweep shows the interpolation midpoint as the mix's gate    | apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)  |     1 |     5 | medium   |
| D4  | Large grids can throw while computing the color range                            | apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)       |     1 |     5 | low      |
| D5  | The last stamp draws an intermediate ramp through a discrete switch.             | apps/playground/src/widgets/FoldStamp/curves.ts:75 (gateCurves)  |     2 |     2 | low      |
| D6  | Grid stamps clip the glow on ordinary single-row layouts.                        | apps/playground/src/widgets/FoldStamp/grid.ts:47 (gridSvg)       |     2 |     2 | low      |
| D7  | A finite grid maximum can produce an invalid fill color.                         | apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)       |     2 |     4 | low      |
| D8  | Empty grid cells render as filled dots on wide stages.                           | apps/playground/src/widgets/FoldStamp/grid.ts:39 (gridSvg)       |     3 |     2 | low      |
| D9  | Tall grid stamps are forced into a square.                                       | apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)    |     4 |     1 | low      |
