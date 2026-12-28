# site.src.styles.api: saturation

Repeated blind reviews of the area `site.src.styles.api` (5 files, 994 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D28 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr ledger report site.src.styles.api` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.17 |    $0.02 |     1.4 |
|   2 | codex  |        8 |   0 |        8 |   0 |   8 |        8.0 |    0.0 |     0.0% | $0.14 |    $0.04 |     1.5 |
|   3 | codex  |        8 |   1 |        9 |   1 |   1 |        9.0 |    0.0 |     2.1% | $0.17 |    $0.05 |     1.5 |
|   4 | codex  |        6 |   6 |       15 |   7 |   1 |       22.9 |    7.9 |    21.3% | $0.32 |    $0.05 |     1.8 |
|   5 | codex  |       10 |   7 |       22 |  10 |   5 |       30.0 |    8.0 |    19.5% | $0.36 |    $0.05 |     2.1 |
|   6 | codex  |        9 |   0 |       22 |   4 |   8 |       22.8 |    0.8 |     4.4% | $0.34 |    $0.07 |     2.2 |
|   7 | codex  |        5 |   5 |       27 |   9 |   8 |       31.3 |    4.3 |    12.6% | $0.28 |    $0.07 |     1.9 |
|   8 | codex  |        8 |   6 |       33 |  13 |  10 |       40.4 |    7.4 |    16.9% | $0.32 |    $0.06 |     2.4 |
|   9 | codex  |        4 |   2 |       35 |  15 |   8 |       47.5 |   12.5 |    19.8% | $0.24 |    $0.07 |     1.6 |
|  10 | codex  |        4 |   1 |       36 |  14 |  10 |       44.8 |    8.8 |    17.0% | $0.35 |    $0.07 |     2.4 |
|  11 | codex  |        6 |   2 |       38 |  14 |  12 |       45.4 |    7.4 |    15.5% | $0.30 |    $0.08 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       16 |       26.0 |   10.0 |    30.9% |       – |
| all sources | Chao2     |        11 |       38 |       11.0 |    7.4 |    15.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                  | where                                                                              | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The reference sort buttons clip their keyboard focus indicators                                                         | site/src/styles/api.css:181 (.api-order)                                           |     1 |     3 | medium   |
| D2  | The inks example clips its left column on narrow phones                                                                 | site/src/styles/examples.css:104 (.live .inks)                                     |     1 |     3 | medium   |
| D3  | The status-lights demo cuts off its Fetch controls on narrow screens                                                    | site/src/styles/guide-status-lights.css:10 (.live .status-row)                     |     1 |     3 | medium   |
| D4  | Unwrapped rig readouts lose their values on narrow screens                                                              | site/src/styles/rig.css:98 (.live .rig-read)                                       |     1 |     3 | medium   |
| D5  | The focused skip link can sit behind the rail logo                                                                      | site/src/styles/site.css:76 (.skip:focus)                                          |     1 |     2 | medium   |
| D6  | Light-mode reference badges have low-contrast kind letters                                                              | site/src/styles/api.css:47 (.api-badge)                                            |     1 |     3 | medium   |
| D7  | Light-mode signature highlighting makes type names and literals hard to read                                            | site/src/styles/api.css:82 (.tk-type, .tk-ref, .tk-lit)                            |     1 |     3 | medium   |
| D8  | Stack-order chips make their A and B identifiers hard to read                                                           | site/src/styles/rig.css:81 (.live .rig-chip)                                       |     1 |     3 | medium   |
| D9  | Wide documentation tables push the entire page wider than the viewport.                                                 | site/src/styles/site.css:177 (.page table)                                         |     3 |     1 | medium   |
| D10 | The home explainer ledger overflows a narrow page                                                                       | site/src/styles/explainer.css:83 (.ledger .num)                                    |     – |     0 | medium   |
| D11 | Turning a voice off dims the control used to turn it back on.                                                           | site/src/styles/explainer.css:101 (.ledger tr.gone)                                |     – |     0 | medium   |
| D12 | On mobile, the export index clips the keyboard focus outline around its filter                                          | site/src/styles/api.css:283 (mobile .api-index)                                    |     4 |     2 | low      |
| D13 | API deprecation labels have too little text contrast in light mode                                                      | site/src/styles/api.css:166 (.api-deprecation p:first-child::before)               |     4 |     3 | low      |
| D14 | The stack-order demo's C chip label has too little contrast                                                             | site/src/styles/rig.css:95 (.live .rig-chip-c)                                     |     4 |     3 | low      |
| D15 | Burst particles stay under 3:1 contrast in light mode even at full opacity                                              | site/src/styles/examples.css:63 (.live-stage:has(.burst))                          |     4 |     1 | low      |
| D16 | The Status Lights demo's animated lights disappear in forced-colors mode                                                | site/src/styles/guide-status-lights.css:16 (.live .status-light)                   |     4 |     3 | medium   |
| D17 | On narrow screens, the Physics load error overlaps the demo controls                                                    | site/src/styles/examples.css:52 (.live .physics-tidy)                              |     4 |     1 | low      |
| D18 | In forced-colors mode, the Reference sort buttons stop showing which one is selected                                    | site/src/styles/api.css:223 (.api-order button[aria-pressed='true'])               |     5 |     2 | medium   |
| D19 | In forced-colors mode, the Inks demo loses the swatch colors it is comparing                                            | site/src/styles/examples.css:126 (.live .inks .dot)                                |     5 |     1 | medium   |
| D20 | In forced-colors mode, the color-mode picker stops showing which thumbnail is selected                                  | site/src/styles/examples.css:199 (.live .picker-strip button[aria-pressed='true']) |     5 |     2 | low      |
| D21 | In forced-colors mode, rig buttons stop showing that they are pressed                                                   | site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])            |     5 |     2 | medium   |
| D22 | Safari can stop exposing the API rows as a table in the mobile layout                                                   | site/src/styles/api.css:292 (.api-rows mobile layout)                              |     5 |     2 | medium   |
| D23 | Safari can stop exposing page tables as tables in the mobile layout                                                     | site/src/styles/site.css:205 (.page > table mobile layout)                         |     5 |     2 | medium   |
| D24 | At narrow widths, wrapped demo controls cover the first result row                                                      | site/src/styles/site.css:252 (--stage-control-room, .stage-control)                |     5 |     2 | medium   |
| D25 | Expanded timelines intercept vertical page swipes                                                                       | site/src/styles/timeline.css:13 (.timeline)                                        |     – |     0 | medium   |
| D26 | The timeline playhead disappears in forced-colors mode.                                                                 | site/src/styles/timeline.css:100 (.timeline-head)                                  |     – |     0 | medium   |
| D27 | The selected picker thumbnail suppresses its keyboard focus indicator in forced-colors mode                             | site/src/styles/examples.css:232 (forced-colors picker selection)                  |     7 |     1 | medium   |
| D28 | The export index can hide a keyboard-focused link behind its sticky controls                                            | site/src/styles/api.css:200 (.api-index-controls)                                  |     7 |     5 | medium   |
| D29 | API fragment links lose their destination highlight in forced-colors mode                                               | site/src/styles/api.css:339 (API fragment target rules)                            |     7 |     2 | low      |
| D30 | The frame-loop rate slider changes rows when its clocks disagree                                                        | site/src/styles/guide-frame-loop.css:3 (.grid-rate)                                |     7 |     4 | low      |
| D31 | Hiding a single-track timeline shrinks its pointer target to 13 pixels                                                  | site/src/styles/timeline.css:99 (collapsed timeline tracks)                        |     7 |     1 | low      |
| D32 | In forced-colors mode, the export index stops showing which export is current                                           | site/src/styles/api.css:274 (.api-index a[aria-current])                           |     8 |     2 | medium   |
| D33 | Reference table member names can overflow the viewport once the mobile layout stacks the cells                          | site/src/styles/api.css:150 (.api-row-name code)                                   |     8 |     1 | low      |
| D34 | Picker scrubbers are clipped on narrow screens with enlarged text                                                       | site/src/styles/examples.css:205 (.live .picker-controls)                          |     8 |     2 | medium   |
| D35 | The text reveal clips whole words at narrow widths with enlarged text                                                   | site/src/styles/examples.css:12 (.live .reveal-word)                               |     8 |     1 | low      |
| D36 | Wrapped timeline labels can be drawn on top of the next track                                                           | site/src/styles/timeline.css:60 (.timeline-name)                                   |     8 |     1 | low      |
| D37 | Prose links rely on an underline with very low contrast                                                                 | site/src/styles/site.css:56 (a)                                                    |     8 |     2 | medium   |
| D38 | Blend mode labels spill into adjacent picker buttons                                                                    | site/src/styles/examples.css:177 (.live .picker-strip)                             |     9 |     1 | medium   |
| D39 | The physics canvas clips most of its keyboard focus indicator                                                           | site/src/styles/examples.css:47 (.live .physics)                                   |     9 |     1 | low      |
| D40 | Long code listings cannot be scrolled with the keyboard in Safari                                                       | site/src/styles/site.css:167 (pre)                                                 |    10 |     1 | medium   |
| D41 | In forced-colors mode, the Glow demo's animated glow disappears                                                         | site/src/styles/examples.css:44 (.live .card)                                      |    11 |     1 | medium   |
| D42 | Future timeline curves have low contrast against their tracks                                                           | site/src/styles/timeline.css:48 (.timeline-ahead .timeline-curve)                  |    11 |     1 | low      |
| D43 | Forced colors remove the play and pause glyphs                                                                          | site/src/styles/glyph.css:9 ([data-glyph]::before)                                 |     – |     0 | low      |
| D44 | Forced colors hide the moving subjects in the crossfade example.                                                        | site/src/styles/live.css:33 (.live .dot)                                           |     – |     0 | medium   |
| D45 | The live demo's blur status can overlap the demo.                                                                       | site/src/styles/live.css:53 (.stage-controls)                                      |     – |     0 | medium   |
| D46 | The crossfade example clips the end dots when they pulse on a narrow phone.                                             | site/src/styles/live.css:25 (.live .dots)                                          |     – |     0 | low      |
| D47 | The live demo's resume instruction is cut off on mobile-width stages                                                    | site/src/styles/live.css:79 (.stage-hint)                                          |     – |     0 | low      |
| D48 | The nine introductory dots are squeezed into ovals on phone widths                                                      | site/src/styles/live.css:29 (.live .dots)                                          |     – |     0 | low      |
| D49 | The playback overlay sits over the physics demo and intercepts clicks meant for its Tidy button                         | site/src/styles/live.css:54 (.stage-controls)                                      |     – |     0 | medium   |
| D50 | In forced colors the color and ink demo's four swatches render in one system color, so their colors can't be told apart | site/src/styles/live.css:88 (forced-colors .live .dot)                             |     – |     0 | medium   |
| D51 | In forced colors the play and pause glyphs take a system color that can match the button face, so they blend in         | site/src/styles/glyph.css:20 (forced-colors [data-glyph]::before)                  |     – |     0 | low      |
| D52 | Live playback controls overflow the stage at 200% text size                                                             | site/src/styles/live.css:55 (.stage-controls)                                      |     – |     0 | medium   |
| D53 | The pause hint can extend into the live demo at narrow widths                                                           | site/src/styles/live.css:55 (.stage-controls)                                      |     – |     0 | medium   |
