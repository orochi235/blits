# panel.ui.Plots: saturation

Repeated blind reviews of the area `panel.ui.Plots` (9 files, 943 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (16.7%). The next defect should cost about $0.15. `skulkr scour report panel.ui.Plots` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.4 |
|   2 | codex  |        7 |   1 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.19 |    $0.04 |     1.8 |
|   3 | codex  |        6 |   1 |       13 |   6 |   3 |       17.0 |    4.0 |    16.7% | $0.23 |    $0.05 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       13 |       17.0 |    4.0 |    16.7% |       – |
| all sources | Chao2     |         3 |       13 |        3.0 |    4.0 |    16.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                                  | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A numeric channel with one sample draws no value                                                 | packages/panel/src/ui/path.ts:58 (pathOf)              |     – |     0 | medium   |
| D2  | Translucent color samples blend with neighboring samples                                         | packages/panel/src/ui/ColorStrip.tsx:65 (ColorStrip)   |     – |     0 | medium   |
| D3  | The sample at the right edge of a color strip is discarded                                       | packages/panel/src/ui/ColorStrip.tsx:62 (ColorStrip)   |     – |     0 | medium   |
| D4  | Named tracks can absorb an unrelated untracked voice                                             | packages/panel/src/ui/lanes.ts:73 (lanesOf)            |     – |     0 | low      |
| D5  | A short sample span under one second gets no default axis padding                                | packages/panel/src/ui/path.ts:35 (timeSpan)            |     – |     0 | low      |
| D6  | Past voices can use all the visible plan lanes and hide upcoming voices                          | packages/panel/src/ui/Plan.tsx:40 (Plan)               |     – |     0 | medium   |
| D7  | An open voice starting at the right edge looks like it starts earlier                            | packages/panel/src/ui/Plan.tsx:150 (SpanBar)           |     – |     0 | low      |
| D8  | Coincident voice marks conceal each other's hover details                                        | packages/panel/src/ui/Plan.tsx:168 (SpanBar)           |     1 |     1 | medium   |
| D9  | An explicit time range lets numeric traces escape the plot                                       | packages/panel/src/ui/ChannelPlot.tsx:64 (ChannelPlot) |     – |     0 | medium   |
| D10 | A long mix name can push toolbar controls outside the panel                                      | packages/panel/src/ui/panel.css:42 (.bp-bar)           |     1 |     1 | medium   |
| D11 | The fixed sidebar can consume the entire width of a docked panel                                 | packages/panel/src/ui/panel.css:106 (.bp-side)         |     – |     0 | medium   |
| D12 | Extreme finite channel values produce invalid plot bounds                                        | packages/panel/src/ui/path.ts:23 (rangeOf)             |     1 |     2 | low      |
| D13 | The time span guard changes explicit sub-millisecond ranges                                      | packages/panel/src/ui/path.ts:35 (timeSpan)            |     – |     0 | low      |
| D14 | Repeated announcements produce duplicate React keys                                              | packages/panel/src/ui/Plan.tsx:67 (Plan)               |     – |     0 | low      |
| D15 | The floating window can open with its collapse control and resize grip offscreen                 | packages/panel/src/ui/panel.css:30 (.bp-window)        |     – |     0 | medium   |
| D16 | A visible track draws arrows for voices beyond the time window.                                  | packages/panel/src/ui/Plan.tsx:119 (LaneRow)           |     1 |     3 | medium   |
| D17 | A missing color sample can leave an earlier color painted in its pixel.                          | packages/panel/src/ui/ColorStrip.tsx:53 (cellsOf)      |     1 |     3 | medium   |
| D18 | A plan continuation arrow can extend past the right edge.                                        | packages/panel/src/ui/Plan.tsx:142 (SpanBar)           |     1 |     3 | low      |
| D19 | The final mark label can overrun the right edge because its available space is unchecked.        | packages/panel/src/ui/Plan.tsx:201 (ticksFor)          |     1 |     1 | low      |
| D20 | An empty requested time range discards the sample range.                                         | packages/panel/src/ui/path.ts:46 (timeSpan)            |     1 |     1 | low      |
| D21 | The weight plot loses a voice's name while its samples are still visible.                        | packages/panel/src/ui/Plots.tsx:16 (weightSeriesFor)   |     1 |     3 | low      |
| D22 | A non-finite timestamp breaks a numeric trace.                                                   | packages/panel/src/ui/path.ts:72 (pathOf)              |     1 |     1 | low      |
| D23 | A color sample before the selected range can paint inside it.                                    | packages/panel/src/ui/ColorStrip.tsx:52 (cellsOf)      |     1 |     2 | low      |
| D24 | Labels for adjacent voices on the same track overlap                                             | packages/panel/src/ui/Plan.tsx:159 (SpanBar)           |     2 |     2 | medium   |
| D25 | Samples outside the explicit time range affect the vertical scale and flatten the visible trace. | packages/panel/src/ui/ChannelPlot.tsx:44 (ChannelPlot) |     3 |     1 | medium   |
