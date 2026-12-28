# apps.playground.widgets: saturation

Repeated blind reviews of the area `apps.playground.widgets` (3 files, 116 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.17. `skulkr ledger report apps.playground.widgets` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.12 |    $0.06 |     0.8 |
|   2 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.08 |    $0.07 |     0.7 |
|   3 | codex  |        2 |   0 |        3 |   1 |   1 |        3.0 |    0.0 |     8.3% | $0.10 |    $0.10 |     0.7 |
|   4 | codex  |        2 |   0 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.09 |    $0.13 |     0.8 |
|   5 | codex  |        2 |   0 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.12 |    $0.17 |     1.0 |
|   6 | codex  |        1 |   1 |        4 |   2 |   0 |        4.8 |    0.8 |    13.0% | $0.33 |    $0.21 |     1.9 |
|   7 | codex  |        1 |   1 |        4 |   2 |   0 |        4.9 |    0.9 |    13.6% | $0.20 |    $0.26 |     0.7 |
|   8 | codex  |        2 |   2 |        6 |   4 |   0 |       11.3 |    5.3 |    28.1% | $0.34 |    $0.23 |     2.5 |
|   9 | codex  |        1 |   0 |        6 |   4 |   0 |       11.3 |    5.3 |    28.4% | $0.16 |    $0.26 |     1.2 |
|  10 | codex  |        1 |   1 |        7 |   5 |   0 |       16.0 |    9.0 |    33.8% | $0.15 |    $0.24 |     1.0 |
|  11 | codex  |        1 |   1 |        8 |   6 |   0 |       21.6 |   13.6 |    38.5% | $0.18 |    $0.23 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.7 |    0.7 |    50.0% |       – |
| all sources | Chao2     |        11 |        8 |       11.0 |   13.6 |    38.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                                                    | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------|------:|------:|----------|
| D1  | Crossing the span sliders silently replaces the selected end time                                                             | apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls render) |     1 |     4 | low      |
| D2  | Revising a rejected draft and then restoring it suppresses the next commit                                                    | apps/playground/src/widgets/draft.ts:13 (useDraft)                       |     1 |     5 | medium   |
| D3  | ChannelPlot span sliders can select a window beyond the sample data                                                           | apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render) |     2 |     1 | low      |
| D4  | After a start anchor is rejected and the voice leaves its span, the anchor cannot be committed again                          | apps/playground/src/widgets/draft.ts:17 (useDraft)                       |     6 |     1 | medium   |
| D5  | The voice-fold story scrubs a standalone playhead over a hand-computed mix instead of running on the mix's own clock and seek | apps/playground/src/widgets/ChannelPlot.stories.tsx:63 (Controls.render) |     7 |     2 | low      |
| D6  | The playhead control can display a time that the plot draws at a different position                                           | apps/playground/src/widgets/ChannelPlot.stories.tsx:56 (Controls)        |     8 |     1 | low      |
| D7  | Committing right after setting or reverting a draft reads the stale previous text                                             | apps/playground/src/widgets/draft.ts:16 (useDraft)                       |     8 |     1 | low      |
| D8  | The span controls draw a playhead where the story says there is none                                                          | apps/playground/src/widgets/ChannelPlot.stories.tsx:73 (Controls.render) |    10 |     1 | low      |
| D9  | Restoring the original visible code can still rewrite an imported patch                                                       | apps/playground/src/widgets/draft.ts:21 (useDraft)                       |    11 |     1 | low      |
