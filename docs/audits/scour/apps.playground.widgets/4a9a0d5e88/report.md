# apps.playground.widgets: saturation

Repeated blind reviews of the area `apps.playground.widgets` (3 files, 116 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D2 has been found 5 times, so it goes to a spot fix first. No new defect is expected. `skulkr scour report apps.playground.widgets` rewrites this file from the ledger.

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

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         5 |        3 |        5.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                     | where                                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------|--------------------------------------------------------------------------|------:|------:|----------|
| D1  | Crossing the span sliders silently replaces the selected end time          | apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls render) |     1 |     4 | low      |
| D2  | Revising a rejected draft and then restoring it suppresses the next commit | apps/playground/src/widgets/draft.ts:13 (useDraft)                       |     1 |     5 | medium   |
| D3  | ChannelPlot span sliders can select a window beyond the sample data        | apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render) |     2 |     1 | low      |
