# site.src.styles.explainer: saturation

Repeated blind reviews of the area `site.src.styles.explainer` (10 files, 558 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (13.6%). The next defect should cost about $0.14. `skulkr scour report site.src.styles.explainer` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.10 |    $0.02 |     1.0 |
|   2 | codex  |        8 |   4 |       10 |   6 |   4 |       12.3 |    2.3 |    18.4% | $0.18 |    $0.03 |     1.3 |
|   3 | codex  |        9 |   2 |       12 |   5 |   3 |       14.8 |    2.8 |    13.6% | $0.19 |    $0.04 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       12 |       14.8 |    2.8 |    13.6% |       – |
| all sources | Chao2     |         3 |       12 |        3.0 |    2.8 |    13.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                     | where                                                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------|---------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing dots become narrow ovals on a 320px screen                       | site/src/styles/guide-scrubbing.css:16 (.live .scrub-column)                    |     1 |     1 | low      |
| D2  | The report badge is exposed to screen readers before the report is live    | site/src/styles/guide-in-order.css:52 (.live .in-order-badge)                   |     1 |     3 | medium   |
| D3  | Forced colors remove the play and pause glyphs                             | site/src/styles/glyph.css:9 ([data-glyph]::before)                              |     1 |     2 | low      |
| D4  | The home explainer ledger overflows a narrow page                          | site/src/styles/explainer.css:83 (.ledger .num)                                 |     1 |     3 | medium   |
| D5  | Expanded timelines intercept vertical page swipes                          | site/src/styles/timeline.css:13 (.timeline)                                     |     1 |     3 | medium   |
| D6  | Forced colors erase which debug lamp Hop will target                       | site/src/styles/guide-debugging.css:22 (.live .debug-lamp[aria-pressed='true']) |     1 |     3 | medium   |
| D7  | Turning a voice off dims the control used to turn it back on.              | site/src/styles/explainer.css:101 (.ledger tr.gone)                             |     2 |     1 | medium   |
| D8  | The live badge text has insufficient contrast in the light theme.          | site/src/styles/guide-in-order.css:50 (.live .in-order-badge)                   |     2 |     2 | low      |
| D9  | The timeline playhead disappears in forced-colors mode.                    | site/src/styles/timeline.css:100 (.timeline-head)                               |     2 |     1 | medium   |
| D10 | The scrubbing guide buttons lose their visible dots in forced-colors mode. | site/src/styles/guide-scrubbing.css:29 (.live .scrub-dot)                       |     2 |     2 | medium   |
| D11 | Forced colors erase the patch-library lamp animations.                     | site/src/styles/guide-patch-library.css:14 (.glow-lamp)                         |     3 |     1 | medium   |
| D12 | Forced colors hide the moving subjects in the crossfade example.           | site/src/styles/live.css:33 (.live .dot)                                        |     3 |     1 | medium   |
