# panel.ui.Plots: saturation

Repeated blind reviews of the area `panel.ui.Plots` (7 files, 943 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D60 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.72. `skulkr ledger report panel.ui.Plots` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |   8 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.4 |
|   2 | codex  |        7 |   1 |       12 |   7 |   5 |       14.4 |    2.5 |    17.0% | $0.19 |    $0.04 |     1.8 |
|   3 | codex  |        6 |   1 |       13 |   7 |   2 |       21.2 |    8.2 |    23.7% | $0.23 |    $0.05 |     1.5 |
|   4 | codex  |        6 |   5 |       19 |  13 |   2 |       50.7 |   31.7 |    40.7% | $0.42 |    $0.06 |     2.0 |
|   5 | codex  |        8 |   5 |       25 |  18 |   3 |       68.2 |   43.2 |    46.2% | $0.45 |    $0.06 |     2.4 |
|   6 | codex  |        8 |   0 |       25 |  12 |   8 |       32.5 |    7.5 |    22.0% | $0.44 |    $0.08 |     2.4 |
|   7 | codex  |        2 |   2 |       27 |  14 |   8 |       37.5 |   10.5 |    26.1% | $0.24 |    $0.08 |     1.1 |
|   8 | codex  |        3 |   2 |       29 |  15 |   9 |       39.9 |   10.9 |    26.7% | $0.23 |    $0.08 |     1.1 |
|   9 | codex  |        4 |   3 |       32 |  17 |  10 |       44.8 |   12.8 |    28.5% | $0.26 |    $0.08 |     1.2 |
|  10 | codex  |        3 |   2 |       34 |  19 |   9 |       52.0 |   18.1 |    31.3% | $0.25 |    $0.09 |     1.1 |
|  11 | codex  |        3 |   1 |       35 |  19 |   9 |       53.2 |   18.2 |    29.9% | $0.21 |    $0.09 |     1.1 |
|  12 | codex  |        5 |   2 |       37 |  20 |   9 |       57.4 |   20.4 |    29.3% | $0.22 |    $0.09 |     1.3 |
|  13 | codex  |        4 |   1 |       38 |  21 |   9 |       60.6 |   22.6 |    29.3% | $0.23 |    $0.10 |     1.2 |
|  14 | codex  |        6 |   6 |       44 |  27 |   9 |       81.6 |   37.6 |    35.2% | $0.28 |    $0.09 |     1.7 |
|  15 | codex  |        4 |   1 |       45 |  25 |  12 |       69.3 |   24.3 |    30.4% | $0.23 |    $0.09 |     1.2 |
|  16 | codex  |        5 |   1 |       46 |  25 |  10 |       75.3 |   29.3 |    28.9% | $0.28 |    $0.10 |     2.3 |
|  17 | codex  |        5 |   2 |       48 |  26 |  11 |       76.9 |   28.9 |    28.4% | $0.36 |    $0.10 |     2.6 |
|  18 | codex  |        4 |   1 |       49 |  27 |  11 |       80.3 |   31.3 |    28.3% | $0.24 |    $0.10 |     1.6 |
|  19 | codex  |        4 |   3 |       52 |  30 |  10 |       94.6 |   42.6 |    30.5% | $0.33 |    $0.10 |     1.8 |
|  20 | codex  |        5 |   4 |       56 |  33 |  11 |      103.0 |   47.0 |    31.9% | $0.33 |    $0.10 |     2.3 |
|  21 | codex  |        4 |   0 |       56 |  30 |  13 |       89.0 |   33.0 |    27.6% | $0.31 |    $0.11 |     1.9 |
|  22 | codex  |        4 |   0 |       56 |  29 |  12 |       89.4 |   33.4 |    25.8% | $0.33 |    $0.11 |     2.2 |
|  23 | codex  |        5 |   0 |       56 |  29 |  10 |       96.2 |   40.2 |    24.9% | $0.31 |    $0.12 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       10.4 |    2.4 |    10.9% |       – |
| all sources | Chao2     |        26 |       66 |       23.0 |   36.8 |    19.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                           | where                                                         | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A numeric channel with one sample draws no value                                                 | packages/panel/src/ui/path.ts:58 (pathOf)                     |     – |     0 | medium   |
| D2  | Translucent color samples blend with neighboring samples                                         | packages/panel/src/ui/ColorStrip.tsx:65 (ColorStrip)          |     – |     0 | medium   |
| D3  | The sample at the right edge of a color strip is discarded                                       | packages/panel/src/ui/ColorStrip.tsx:62 (ColorStrip)          |     – |     0 | medium   |
| D4  | Named tracks can absorb an unrelated untracked voice                                             | packages/panel/src/ui/lanes.ts:73 (lanesOf)                   |     – |     0 | low      |
| D5  | A short sample span under one second gets no default axis padding                                | packages/panel/src/ui/path.ts:35 (timeSpan)                   |     – |     0 | low      |
| D6  | Past voices can use all the visible plan lanes and hide upcoming voices                          | packages/panel/src/ui/Plan.tsx:40 (Plan)                      |     5 |     1 | medium   |
| D7  | An open voice starting at the right edge looks like it starts earlier                            | packages/panel/src/ui/Plan.tsx:150 (SpanBar)                  |     4 |     1 | low      |
| D8  | Coincident voice marks conceal each other's hover details                                        | packages/panel/src/ui/Plan.tsx:168 (SpanBar)                  |     1 |     1 | medium   |
| D9  | An explicit time range lets numeric traces escape the plot                                       | packages/panel/src/ui/ChannelPlot.tsx:64 (ChannelPlot)        |     – |     0 | medium   |
| D10 | A long mix name can push toolbar controls outside the panel                                      | packages/panel/src/ui/panel.css:42 (.bp-bar)                  |     1 |     1 | medium   |
| D11 | The fixed sidebar can consume the entire width of a docked panel                                 | packages/panel/src/ui/panel.css:106 (.bp-side)                |     – |     0 | medium   |
| D12 | Extreme finite channel values produce invalid plot bounds                                        | packages/panel/src/ui/path.ts:23 (rangeOf)                    |     1 |     1 | low      |
| D13 | The time span guard changes explicit sub-millisecond ranges                                      | packages/panel/src/ui/path.ts:35 (timeSpan)                   |     – |     0 | low      |
| D14 | Repeated announcements produce duplicate React keys                                              | packages/panel/src/ui/Plan.tsx:67 (Plan)                      |     – |     0 | low      |
| D15 | The floating window can open with its collapse control and resize grip offscreen                 | packages/panel/src/ui/panel.css:30 (.bp-window)               |     – |     0 | medium   |
| D16 | A visible track draws arrows for voices beyond the time window.                                  | packages/panel/src/ui/Plan.tsx:119 (LaneRow)                  |     1 |     3 | medium   |
| D17 | A missing color sample can leave an earlier color painted in its pixel.                          | packages/panel/src/ui/ColorStrip.tsx:53 (cellsOf)             |     1 |     3 | medium   |
| D18 | A plan continuation arrow can extend past the right edge.                                        | packages/panel/src/ui/Plan.tsx:142 (SpanBar)                  |     1 |     3 | low      |
| D19 | The final mark label can overrun the right edge because its available space is unchecked.        | packages/panel/src/ui/Plan.tsx:201 (ticksFor)                 |     1 |     1 | low      |
| D20 | An empty requested time range discards the sample range.                                         | packages/panel/src/ui/path.ts:46 (timeSpan)                   |     1 |     1 | low      |
| D21 | The weight plot loses a voice's name while its samples are still visible.                        | packages/panel/src/ui/Plots.tsx:16 (weightSeriesFor)          |     1 |     3 | low      |
| D22 | A non-finite timestamp breaks a numeric trace.                                                   | packages/panel/src/ui/path.ts:72 (pathOf)                     |     1 |     1 | low      |
| D23 | A color sample before the selected range can paint inside it.                                    | packages/panel/src/ui/ColorStrip.tsx:52 (cellsOf)             |     1 |     2 | low      |
| D24 | Labels for adjacent voices on the same track overlap                                             | packages/panel/src/ui/Plan.tsx:159 (SpanBar)                  |     2 |     2 | medium   |
| D25 | Samples outside the explicit time range affect the vertical scale and flatten the visible trace. | packages/panel/src/ui/ChannelPlot.tsx:44 (ChannelPlot)        |     3 |     1 | medium   |
| D26 | Overlapping voices on the same track can completely hide one voice's bar                         | packages/panel/src/ui/Plan.tsx:131 (LaneRow)                  |     4 |     3 | medium   |
| D27 | The weight plot leaves out the fallback-read status that the channel plots show                  | packages/panel/src/ui/Plots.tsx:87 (Plots)                    |     4 |     1 | low      |
| D28 | A voice outside the time window can push a track past the plan's lane limit                      | packages/panel/src/ui/lanes.ts:90 (lanesIn)                   |     4 |     1 | medium   |
| D29 | A long track label runs past the plot axis that the plan shares with the plots                   | packages/panel/src/ui/Plan.tsx:128 (LaneRow)                  |     4 |     2 | low      |
| D30 | A touch swipe that starts on a numeric chart cannot scroll the panel                             | packages/panel/src/ui/ChannelPlot.tsx:22 (ChannelPlot styles) |     4 |     1 | medium   |
| D31 | Color strips allocate layer rows for samples outside the displayed range                         | packages/panel/src/ui/ColorStrip.tsx:84 (ColorStrip)          |     5 |     2 | low      |
| D32 | The plan caption changes style when the last numeric plot goes away                              | packages/panel/src/ui/Plan.tsx:51 (Plan)                      |     5 |     2 | low      |
| D33 | Clipping the lane history leaves displayed lanes sorted by starts that are no longer visible     | packages/panel/src/ui/lanes.ts:90 (lanesIn)                   |     5 |     2 | low      |
| D34 | A plot playhead intercepts the series hover target at the current sample                         | packages/panel/src/ui/ChannelPlot.tsx:27 (ChannelPlot)        |     5 |     2 | low      |
| D35 | Right-to-left hosts reverse plan label anchors without reversing their positions                 | packages/panel/src/ui/panel.css:1 (:host)                     |     5 |     3 | low      |
| D36 | A continuation arrow can start before its voice starts                                           | packages/panel/src/ui/Plan.tsx:196 (SpanBar)                  |     7 |     5 | low      |
| D37 | A cue canceled before it begins is drawn as if it played                                         | packages/panel/src/ui/lanes.ts:66 (lanesOf)                   |     7 |     4 | medium   |
| D38 | A clipped short voice loses its name on hover in the plan                                        | packages/panel/src/ui/Plan.tsx:210 (SpanBar)                  |     8 |     1 | low      |
| D39 | Partially pulled subjects label displayed channels as read by the panel                          | packages/panel/src/ui/Plots.tsx:60 (Plots)                    |     8 |     4 | medium   |
| D40 | A plan caption changes style when a numeric plot mounts                                          | packages/panel/src/ui/Plan.tsx:67 (Plan)                      |     9 |     1 | low      |
| D41 | Picking a subject can hide upcoming marks on a reversing mix                                     | packages/panel/src/ui/lanes.ts:117 (axisOf)                   |     9 |     2 | medium   |
| D42 | The weight plot claims its weights came from a fallback pose read                                | packages/panel/src/ui/Plots.tsx:87 (Plots)                    |     9 |     1 | low      |
| D43 | Overlapping voices on the same track draw their continuation arrows on top of each other         | packages/panel/src/ui/Plan.tsx:7 (Plan and SpanBar)           |    10 |     1 | low      |
| D44 | The mix trace covers a coincident solo trace, so the solo trace's hover label cannot be reached  | packages/panel/src/ui/ChannelPlot.tsx:74 (ChannelPlot)        |    10 |     1 | low      |
| D45 | Two voices on one track lose their individual colors in the plan                                 | packages/panel/src/ui/Plan.tsx:162 (LaneRow)                  |    11 |     1 | low      |
| D46 | Reverse playback can give a scheduled voice an invisible bar in the plan                         | packages/panel/src/ui/lanes.ts:66 (lanesOf)                   |    12 |     1 | medium   |
| D47 | The documented huge-value plot clips out the values it claims to show                            | packages/panel/src/ui/path.ts:35 (rangeOf)                    |    12 |     1 | low      |
| D48 | A color sample whose interval starts at the right edge can overwrite an in-range color           | packages/panel/src/ui/ColorStrip.tsx:57 (cellsOf)             |    13 |     1 | low      |
| D49 | ColorStrip loses samples recorded in descending time                                             | packages/panel/src/ui/ColorStrip.tsx:51 (cellsOf)             |    14 |     2 | medium   |
| D50 | Fractional strip widths let a right-edge sample overwrite part of the previous pixel             | packages/panel/src/ui/ColorStrip.tsx:59 (cellsOf)             |    14 |     2 | low      |
| D51 | A canceled cue can lose its visible marks when its start is outside the plot                     | packages/panel/src/ui/lanes.ts:95 (lanesIn)                   |    14 |     1 | low      |
| D52 | Mark-only voices allocate extra bar rows on busy tracks                                          | packages/panel/src/ui/Plan.tsx:48 (Plan)                      |    14 |     5 | low      |
| D53 | The plan shades and labels the wrong side as ahead during reverse playback                       | packages/panel/src/ui/Plan.tsx:64 (Plan)                      |    14 |     5 | medium   |
| D54 | A live plot can keep naming a trace that moved away from the pointer                             | packages/panel/src/ui/ChannelPlot.tsx:64 (ChannelPlot)        |    14 |     4 | medium   |
| D55 | The playhead can completely cover the newest color sample in a color strip                       | packages/panel/src/ui/ColorStrip.tsx:133 (ColorStrip)         |    15 |     1 | medium   |
| D56 | Lane truncation can cut through a letter                                                         | packages/panel/src/ui/Plan.tsx:142 (LaneRow)                  |    16 |     1 | low      |
| D57 | A gridded plot can drop a mark the agent sent within its lookahead                               | packages/panel/src/ui/Plots.tsx:51 (Plots)                    |    17 |     1 | low      |
| D58 | Cropped plots draw an off-screen playhead at an in-range time                                    | packages/panel/src/ui/ChannelPlot.tsx:51 (ChannelPlot)        |    17 |     1 | low      |
| D59 | Opaque color runs can show checkerboard seams between them at ordinary browser zoom levels       | packages/panel/src/ui/ColorStrip.tsx:125 (ColorStrip)         |    18 |     1 | low      |
| D60 | A stationary pointer over empty plot space misses traces that move underneath it                 | packages/panel/src/ui/ChannelPlot.tsx:103 (ChannelPlot)       |    19 |     5 | medium   |
| D61 | Plan ticks hide short announcement names that fit beside their marks                             | packages/panel/src/ui/Plan.tsx:262 (ticksFor)                 |    19 |     4 | low      |
| D62 | The plan's full mark labels are available only on hover                                          | packages/panel/src/ui/Plan.tsx:80 (Plan)                      |    19 |     1 | medium   |
| D63 | The plan shades marks that already passed on a gridded mix as still ahead                        | packages/panel/src/ui/Plots.tsx:57 (Plots)                    |    20 |     1 | medium   |
| D64 | Reverse playback can leave the shared axis with no room ahead                                    | packages/panel/src/ui/lanes.ts:132 (axisOf)                   |    20 |     3 | medium   |
| D65 | Full-width track names run past the plan's right edge                                            | packages/panel/src/ui/Plan.tsx:155 (LaneRow)                  |    20 |     3 | low      |
| D66 | The color playhead can jump to the right after leaving the latest swatch                         | packages/panel/src/ui/ColorStrip.tsx:111 (ColorStrip)         |    20 |     4 | low      |
