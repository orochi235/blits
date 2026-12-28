# apps.playground.widgets.FoldStamp: saturation

Repeated blind reviews of the area `apps.playground.widgets.FoldStamp` (8 files, 376 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.22. `skulkr ledger report apps.playground.widgets.FoldStamp` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        3 |   3 |   0 |          – |      – |        – | $0.13 |    $0.04 |     1.0 |
|   2 | codex  |        7 |   3 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.12 |    $0.04 |     1.4 |
|   3 | codex  |        6 |   1 |        7 |   3 |   1 |        8.0 |    1.0 |    16.1% | $0.14 |    $0.06 |     1.2 |
|   4 | codex  |        8 |   1 |        8 |   2 |   2 |        8.8 |    0.8 |     5.7% | $0.19 |    $0.07 |     1.9 |
|   5 | codex  |        6 |   0 |        8 |   1 |   3 |        8.1 |    0.1 |     1.5% | $0.16 |    $0.09 |     1.4 |
|   6 | codex  |        5 |   4 |       12 |   5 |   3 |       15.5 |    3.5 |    13.4% | $0.25 |    $0.08 |     1.9 |
|   7 | codex  |        4 |   1 |       13 |   3 |   6 |       13.6 |    0.6 |     5.3% | $0.22 |    $0.09 |     1.3 |
|   8 | codex  |        5 |   1 |       14 |   3 |   4 |       15.0 |    1.0 |     5.6% | $0.21 |    $0.10 |     1.5 |
|   9 | codex  |        3 |   0 |       14 |   3 |   4 |       15.0 |    1.0 |     5.4% | $0.22 |    $0.12 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        6 |        6.4 |    0.4 |     9.4% |       – |
| all sources | Chao2     |         9 |       14 |        9.0 |    1.0 |     5.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                                 | first | codex | severity |
|-----|----------------------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | The last-rule stamp ignores the selected voice weight                            | apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)      |     1 |     5 | medium   |
| D2  | The glowing stamp composites overlapping paths before applying additive blending | apps/playground/src/widgets/FoldStamp/stamp.ts:75 (stampSvg)          |     1 |     5 | medium   |
| D3  | The last-rule weight sweep shows the interpolation midpoint as the mix's gate    | apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)       |     1 |     6 | medium   |
| D4  | Large grids can throw while computing the color range                            | apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)            |     1 |     5 | low      |
| D5  | The last stamp draws an intermediate ramp through a discrete switch.             | apps/playground/src/widgets/FoldStamp/curves.ts:75 (gateCurves)       |     2 |     2 | low      |
| D6  | Grid stamps clip the glow on ordinary single-row layouts.                        | apps/playground/src/widgets/FoldStamp/grid.ts:47 (gridSvg)            |     2 |     2 | low      |
| D7  | A finite grid maximum can produce an invalid fill color.                         | apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)            |     2 |     4 | low      |
| D8  | Empty grid cells render as filled dots on wide stages.                           | apps/playground/src/widgets/FoldStamp/grid.ts:39 (gridSvg)            |     3 |     2 | low      |
| D9  | Tall grid stamps are forced into a square.                                       | apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)         |     4 |     1 | low      |
| D10 | The mean stamp uses the incoming weight as the interpolation fraction            | apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)      |     6 |     4 | medium   |
| D11 | Bounds accepted for unbounded rules can distort the stamp                        | apps/playground/src/widgets/FoldStamp/stamp.ts:12 (StampOptions)      |     6 |     4 | low      |
| D12 | The grid stamp emits infinite dimensions for an empty letters stage              | apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)         |     6 |     4 | medium   |
| D13 | The image clips plotted endpoints at the smallest story size                     | apps/playground/src/widgets/FoldStamp/FoldStamp.module.css:3 (.stamp) |     6 |     1 | low      |
| D14 | A zero-weight max stamp can raise the held value                                 | apps/playground/src/widgets/FoldStamp/curves.ts:53 (stampCurves)      |     7 |     2 | medium   |
| D15 | Narrow bounded curves clip the glowing stamp's halo                              | apps/playground/src/widgets/FoldStamp/stamp.ts:79 (stampSvg)          |     8 |     1 | low      |
