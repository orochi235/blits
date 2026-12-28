# site.src.styles.rig: saturation

Repeated blind reviews of the area `site.src.styles.rig` (10 files, 647 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.70). The next defect should cost about $0.35. `skulkr ledger report site.src.styles.rig` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |   9 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.4 |
|   2 | codex  |        8 |   1 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.19 |    $0.04 |     2.2 |
|   3 | codex  |        7 |   0 |       12 |   6 |   0 |       22.0 |   10.0 |    20.8% | $0.18 |    $0.05 |     2.0 |
|   4 | codex  |        5 |   5 |       17 |  11 |   0 |       58.3 |   41.3 |    35.6% | $0.29 |    $0.05 |     1.4 |
|   5 | codex  |        7 |   2 |       19 |   9 |   4 |       27.1 |    8.1 |    21.0% | $0.34 |    $0.07 |     1.7 |
|   6 | codex  |        6 |   3 |       22 |  12 |   1 |       49.5 |   27.5 |    28.3% | $0.36 |    $0.07 |     2.1 |
|   7 | codex  |        8 |   8 |       30 |  20 |   1 |      111.4 |   81.4 |    40.1% | $0.27 |    $0.06 |     1.9 |
|   8 | codex  |        3 |   3 |       33 |  23 |   1 |      143.7 |  110.7 |    43.7% | $0.26 |    $0.06 |     1.8 |
|   9 | codex  |        7 |   6 |       39 |  28 |   2 |      213.2 |  174.2 |    46.6% | $0.27 |    $0.06 |     2.0 |
|  10 | codex  |       10 |   3 |       42 |  25 |   7 |       82.2 |   40.2 |    34.1% | $0.26 |    $0.06 |     1.8 |
|  11 | codex  |        9 |   2 |       44 |  25 |   4 |      115.0 |   71.0 |    31.1% | $0.30 |    $0.07 |     2.5 |
|  12 | codex  |        2 |   0 |       44 |  24 |   4 |      110.0 |   66.0 |    29.1% | $0.18 |    $0.07 |     0.9 |
|  13 | codex  |        6 |   1 |       45 |  23 |   5 |       93.8 |   48.8 |    25.8% | $0.30 |    $0.08 |     2.0 |
|  14 | codex  |        6 |   0 |       45 |  22 |   6 |       82.5 |   37.5 |    23.0% | $0.24 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       23 |       31.8 |    8.8 |    17.2% |       – |
| all sources | Chao2     |        17 |       57 |       14.0 |   32.7 |    20.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                  | where                                                                           | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing dots become narrow ovals on a 320px screen                                                                    | site/src/styles/guide-scrubbing.css:16 (.live .scrub-column)                    |     – |     0 | low      |
| D2  | The report badge is exposed to screen readers before the report is live                                                 | site/src/styles/guide-in-order.css:52 (.live .in-order-badge)                   |     – |     0 | medium   |
| D3  | Forced colors remove the play and pause glyphs                                                                          | site/src/styles/glyph.css:9 ([data-glyph]::before)                              |     1 |     1 | low      |
| D4  | Expanded timelines intercept vertical page swipes                                                                       | site/src/styles/timeline.css:13 (.timeline)                                     |     – |     0 | medium   |
| D5  | Forced colors erase which debug lamp Hop will target                                                                    | site/src/styles/guide-debugging.css:22 (.live .debug-lamp[aria-pressed='true']) |     – |     0 | medium   |
| D6  | The live badge text has insufficient contrast in the light theme.                                                       | site/src/styles/guide-in-order.css:50 (.live .in-order-badge)                   |     – |     0 | low      |
| D7  | The timeline playhead disappears in forced-colors mode.                                                                 | site/src/styles/timeline.css:100 (.timeline-head)                               |     – |     0 | medium   |
| D8  | The scrubbing guide buttons lose their visible dots in forced-colors mode.                                              | site/src/styles/guide-scrubbing.css:29 (.live .scrub-dot)                       |     – |     0 | medium   |
| D9  | Forced colors erase the patch-library lamp animations.                                                                  | site/src/styles/guide-patch-library.css:14 (.glow-lamp)                         |     – |     0 | medium   |
| D10 | Forced colors hide the moving subjects in the crossfade example.                                                        | site/src/styles/live.css:33 (.live .dot)                                        |     1 |     1 | medium   |
| D11 | Unwrapped rig readouts lose their values on narrow screens                                                              | site/src/styles/rig.css:98 (.live .rig-read)                                    |     – |     0 | medium   |
| D12 | Stack-order chips make their A and B identifiers hard to read                                                           | site/src/styles/rig.css:81 (.live .rig-chip)                                    |     – |     0 | medium   |
| D13 | The live demo's blur status can overlap the demo.                                                                       | site/src/styles/live.css:53 (.stage-controls)                                   |     1 |     3 | medium   |
| D14 | Forced colors erase the rig buttons' selected state.                                                                    | site/src/styles/rig.css:64 (.rig-row button[aria-pressed='true'])               |     1 |     3 | medium   |
| D15 | Forced colors hide the Retheme demo's color changes.                                                                    | site/src/styles/rig.css:123 (.mock descendants)                                 |     1 |     3 | medium   |
| D16 | The debugging guide's columnar readout wraps instead of scrolling.                                                      | site/src/styles/guide-debugging.css:26 (.debug-read)                            |     1 |     1 | medium   |
| D17 | The debugging lamps lose their pulse in forced colors.                                                                  | site/src/styles/guide-debugging.css:17 (.debug-lamp)                            |     1 |     3 | medium   |
| D18 | The effects-in-order underline disappears in forced colors.                                                             | site/src/styles/guide-in-order.css:26 (.in-order-rule)                          |     1 |     3 | medium   |
| D19 | The React guide's card buttons ignore mouse and touch input.                                                            | site/src/styles/guide-react.css:13 (.react-demo .card)                          |     1 |     3 | high     |
| D20 | The crossfade example clips the end dots when they pulse on a narrow phone.                                             | site/src/styles/live.css:25 (.live .dots)                                       |     1 |     1 | low      |
| D21 | Rig comparison canvases are clipped below the grid's fixed column minimum.                                              | site/src/styles/rig.css:34 (.rig-pair)                                          |     1 |     1 | low      |
| D22 | Lit debugging lamps wash out their labels in dark mode.                                                                 | site/src/styles/guide-debugging.css:17 (.live .debug-lamp)                      |     2 |     1 | medium   |
| D23 | Debugging lamps lose their keyboard focus ring in forced-colors mode                                                    | site/src/styles/guide-debugging.css:41 (.live .debug-lamp)                      |     4 |     3 | medium   |
| D24 | Scrubbing ghosts have too little contrast to reliably show the future position                                          | site/src/styles/guide-scrubbing.css:36 (.live .scrub-ghost)                     |     4 |     1 | low      |
| D25 | The live demo's resume instruction is cut off on mobile-width stages                                                    | site/src/styles/live.css:79 (.stage-hint)                                       |     4 |     3 | low      |
| D26 | Pressed rig buttons lose their distinct keyboard focus ring in forced-colors mode                                       | site/src/styles/rig.css:187 (.live .rig-row button[aria-pressed='true'])        |     4 |     3 | medium   |
| D27 | The stack-order C chip's label has insufficient contrast                                                                | site/src/styles/rig.css:97 (.live .rig-chip-c)                                  |     4 |     2 | low      |
| D28 | The debugging guide's readout clips its weight column inside a scroll area that keyboard users cannot scroll            | site/src/styles/guide-debugging.css:29 (.live .rig-read.debug-read)             |     5 |     1 | medium   |
| D29 | The nine introductory dots are squeezed into ovals on phone widths                                                      | site/src/styles/live.css:29 (.live .dots)                                       |     5 |     1 | low      |
| D30 | The playback overlay sits over the physics demo and intercepts clicks meant for its Tidy button                         | site/src/styles/live.css:54 (.stage-controls)                                   |     6 |     1 | medium   |
| D31 | In forced colors the color and ink demo's four swatches render in one system color, so their colors can't be told apart | site/src/styles/live.css:88 (forced-colors .live .dot)                          |     6 |     1 | medium   |
| D32 | In forced colors the play and pause glyphs take a system color that can match the button face, so they blend in         | site/src/styles/glyph.css:20 (forced-colors [data-glyph]::before)               |     6 |     1 | low      |
| D33 | The stack-order demo's C chip label has too little contrast                                                             | site/src/styles/rig.css:95 (.live .rig-chip-c)                                  |     – |     0 | low      |
| D34 | In forced-colors mode, rig buttons stop showing that they are pressed                                                   | site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])         |     – |     0 | medium   |
| D35 | The status-lights demo cuts off its Fetch controls on narrow screens                                                    | site/src/styles/guide-status-lights.css:10 (.live .status-row)                  |     – |     0 | medium   |
| D36 | The Status Lights demo's animated lights disappear in forced-colors mode                                                | site/src/styles/guide-status-lights.css:16 (.live .status-light)                |     – |     0 | medium   |
| D37 | The home explainer ledger overflows a narrow page                                                                       | site/src/styles/explainer.css:83 (.ledger .num)                                 |     – |     0 | medium   |
| D38 | Turning a voice off dims the control used to turn it back on.                                                           | site/src/styles/explainer.css:101 (.ledger tr.gone)                             |     – |     0 | medium   |
| D39 | Explainer transport overflows the page at 200% text size                                                                | site/src/styles/explainer.css:23 (.explainer-transport)                         |     7 |     4 | medium   |
| D40 | The React demo clips its render and frame counters at 200% text size                                                    | site/src/styles/guide-react.css:31 (.react-counts)                              |     7 |     4 | medium   |
| D41 | The scrubbing guide clips dot buttons at 200% text size                                                                 | site/src/styles/guide-scrubbing.css:8 (.scrub-dots)                             |     7 |     4 | medium   |
| D42 | The scrubbing guide draws enabled and disabled dots identically in forced colors                                        | site/src/styles/guide-scrubbing.css:53 (.live .scrub-dot)                       |     7 |     1 | low      |
| D43 | Status lights clips Fetch buttons at 200% text size                                                                     | site/src/styles/guide-status-lights.css:10 (.status-row)                        |     7 |     2 | medium   |
| D44 | Live playback controls overflow the stage at 200% text size                                                             | site/src/styles/live.css:55 (.stage-controls)                                   |     7 |     2 | medium   |
| D45 | Retheme clips part of the Preview token at 200% text size                                                               | site/src/styles/rig.css:158 (.live .mock-row)                                   |     7 |     4 | medium   |
| D46 | Effects in order clips its report heading at 200% text size                                                             | site/src/styles/guide-in-order.css:12 (.live .in-order-head)                    |     7 |     3 | medium   |
| D47 | Repeated Hop clicks can send the selected lamp out of the debugging stage                                               | site/src/styles/guide-debugging.css:18 (.live .debug-lamp)                      |     8 |     1 | low      |
| D48 | Keyboard focus hides the debugging lamp's pulse in forced colors                                                        | site/src/styles/guide-debugging.css:47 (.live .debug-lamp:focus-visible)        |     8 |     4 | low      |
| D49 | Rapid hops can clip the scrubbing demo's current and projected dots                                                     | site/src/styles/guide-scrubbing.css:16 (.live .scrub-column)                    |     8 |     1 | low      |
| D50 | Scrubbing dots keep their clickable appearance after the debug panel disables them                                      | site/src/styles/guide-scrubbing.css:29 (.scrub-dot)                             |     9 |     2 | low      |
| D51 | Status lights lose their reply flash in Windows High Contrast (forced colors)                                           | site/src/styles/guide-status-lights.css:22 (.status-light)                      |     9 |     1 | low      |
| D52 | The pause hint can extend into the live demo at narrow widths                                                           | site/src/styles/live.css:55 (.stage-controls)                                   |     9 |     5 | medium   |
| D53 | The report's unrevealed text is exposed to screen readers before it is revealed                                         | site/src/styles/guide-in-order.css:39 (.in-order-rest)                          |     9 |     1 | low      |
| D54 | Dimmed ledger values fall below readable text contrast                                                                  | site/src/styles/explainer.css:112 (.ledger tr.gone > td)                        |     9 |     1 | low      |
| D55 | Disabled rig controls keep their enabled appearance                                                                     | site/src/styles/rig.css:56 (.rig-row button)                                    |     9 |     1 | low      |
| D56 | The scrubbing guide hides the projected marker when it coincides with the current dot                                   | site/src/styles/guide-scrubbing.css:36 (.live .scrub-ghost)                     |    10 |     2 | medium   |
| D57 | Query names overlap status text in the compressed status grid                                                           | site/src/styles/guide-status-lights.css:10 (.live .status-row)                  |    10 |     3 | medium   |
| D58 | Forced colors erase the explainer ledger's voice color keys                                                             | site/src/styles/explainer.css:116 (.swatch)                                     |    10 |     2 | low      |
| D59 | The rig's minimum slider width can put its track outside the clipping edge                                              | site/src/styles/rig.css:71 (.rig-row input[type='range'])                       |    11 |     1 | medium   |
| D60 | The debugging lamp row loses its end buttons on narrow pages with enlarged text                                         | site/src/styles/guide-debugging.css:2 (.debug-lamps)                            |    11 |     1 | medium   |
| D61 | Stack-order chips lose their color key in forced colors                                                                 | site/src/styles/rig.css:91 (.rig-chip-a, .rig-chip-b, .rig-chip-c)              |    13 |     1 | low      |
| D62 | Expanded timelines intercept vertical page swipes                                                                       | site/src/styles/timeline.css:13 (.timeline)                                     |     – |     0 | medium   |
| D63 | The timeline playhead disappears in forced-colors mode.                                                                 | site/src/styles/timeline.css:100 (.timeline-head)                               |     – |     0 | medium   |
| D64 | The frame-loop rate slider changes rows when its clocks disagree                                                        | site/src/styles/guide-frame-loop.css:3 (.grid-rate)                             |     – |     0 | low      |
| D65 | Hiding a single-track timeline shrinks its pointer target to 13 pixels                                                  | site/src/styles/timeline.css:99 (collapsed timeline tracks)                     |     – |     0 | low      |
| D66 | Wrapped timeline labels can be drawn on top of the next track                                                           | site/src/styles/timeline.css:60 (.timeline-name)                                |     – |     0 | low      |
| D67 | Future timeline curves have low contrast against their tracks                                                           | site/src/styles/timeline.css:48 (.timeline-ahead .timeline-curve)               |     – |     0 | low      |
