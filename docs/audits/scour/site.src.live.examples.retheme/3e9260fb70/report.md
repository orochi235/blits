# site.src.live.examples.retheme: saturation

Repeated blind reviews of the area `site.src.live.examples.retheme` (4 files, 440 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.41. `skulkr scour report site.src.live.examples.retheme` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.38 |    $0.13 |     1.8 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.36 |    $0.18 |     1.9 |
|   3 | codex  |        5 |   2 |        6 |   3 |   1 |        7.0 |    1.0 |    20.5% | $0.41 |    $0.19 |     2.8 |
|   4 | codex  |        3 |   1 |        7 |   4 |   1 |        9.3 |    2.3 |    24.5% | $0.34 |    $0.21 |     1.5 |
|   5 | codex  |        4 |   1 |        8 |   4 |   2 |       11.2 |    3.2 |    17.8% | $0.34 |    $0.23 |     1.5 |
|   6 | codex  |        2 |   1 |        9 |   4 |   3 |       11.2 |    2.2 |    15.4% | $0.44 |    $0.25 |     2.0 |
|   7 | codex  |        2 |   0 |        9 |   3 |   3 |       10.3 |    1.3 |    10.2% | $0.36 |    $0.29 |     1.7 |
|   8 | codex  |        2 |   1 |       10 |   4 |   3 |       12.3 |    2.3 |    13.7% | $0.39 |    $0.30 |     1.7 |
|   9 | codex  |        1 |   0 |       10 |   4 |   3 |       12.4 |    2.4 |    13.5% | $0.42 |    $0.34 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        12 |       18 |        9.0 |   15.3 |    25.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                             | where                                                               | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------|------:|------:|----------|
| D1  | Rapid brand changes briefly bring back the original indigo theme                                                                   | site/src/live/examples/retheme.ts:143 (pick)                        |     – |     0 | medium   |
| D2  | Retheme treats constant OKLab lightness as constant text contrast                                                                  | site/src/live/examples/retheme.ts:16 (THEME comment)                |     – |     0 | low      |
| D3  | Retheme promises constant chroma for colors that cannot retain it in sRGB.                                                         | site/src/live/examples/retheme.ts:15 (THEME)                        |     – |     0 | low      |
| D4  | A hovering card moves its own hit target away from the pointer                                                                     | site/src/live/examples/glow.ts:53 (demo frame callback)             |     – |     0 | medium   |
| D5  | The reveal stops repeating when a pass is retired before coast                                                                     | site/src/live/examples/reveal.ts:59 (play)                          |     – |     0 | medium   |
| D6  | The reveal does not rearm a replayed pass after a seek                                                                             | site/src/live/examples/reveal.ts:59 (play)                          |     – |     0 | medium   |
| D7  | The reveal can finish before a delayed first frame observes its letters                                                            | site/src/live/examples/reveal.ts:48 (play)                          |     – |     0 | low      |
| D8  | The reveal stays visible when focus is lost during its frozen hold.                                                                | site/src/live/examples/reveal.ts:65 (demo frame registration)       |     – |     0 | medium   |
| D9  | Stopping the glow demo leaves its card row in the supplied root                                                                    | site/src/live/examples/glow.ts:22 (demo setup)                      |     – |     0 | low      |
| D10 | Stopping the reveal demo leaves its text in the supplied root                                                                      | site/src/live/examples/reveal.ts:38 (demo setup)                    |     – |     0 | low      |
| D11 | The reveal can wrap in the middle of a word                                                                                        | site/src/live/examples/reveal.ts:39 (demo setup)                    |     – |     0 | low      |
| D12 | Glow's seek history omits the pointer input that drives the animation                                                              | site/src/live/examples/glow.ts:48 (demo setup)                      |     – |     0 | medium   |
| D13 | Reveal can show the full phrase before the first animation frame.                                                                  | site/src/live/examples/reveal.ts:41 (demo setup)                    |     – |     0 | low      |
| D14 | Ending one touch clears the glow for a second touch still on a card                                                                | site/src/live/examples/glow.ts:40 (demo setup pointerleave handler) |     – |     0 | low      |
| D15 | Stopping the inks demo leaves its swatch grid mounted in the root                                                                  | site/src/live/examples/inks.ts:37 (demo setup)                      |     1 |     5 | medium   |
| D16 | Stopping the retheme demo leaves its mock and controls mounted in the root                                                         | site/src/live/examples/retheme.ts:112 (demo setup)                  |     1 |     5 | medium   |
| D17 | Quickly re-enabling Disabled leaves the mute effect stalled                                                                        | site/src/live/examples/retheme.ts:174 (Disabled click handler)      |     1 |     2 | low      |
| D18 | Inks begins its swatch animation partway through, at an offset set by how long the page has been open                              | site/src/live/examples/inks.ts:61 (demo setup)                      |     2 |     2 | low      |
| D19 | Cycle distorts its authored hue before the color reaches the dashboard                                                             | site/src/live/examples/retheme.ts:38 (cycle)                        |     3 |     1 | low      |
| D20 | Panel seeks leave the demos visually frozen while the stage is paused                                                              | site/src/live/examples/retheme.ts:191 (demo frame)                  |     3 |     1 | medium   |
| D21 | A pointer entering a card before the first draw makes the card snap to full lift instead of easing up                              | site/src/live/examples/glow.ts:64 (demo setup)                      |     4 |     1 | low      |
| D22 | Dragging a touch from one glow card to another leaves the first card highlighted                                                   | site/src/live/examples/glow.ts:48 (demo pointer handlers)           |     5 |     5 | low      |
| D23 | Turning Disabled back on quickly stalls the saturation transition                                                                  | site/src/live/examples/retheme.ts:174 (Disabled button handler)     |     – |     0 | low      |
| D24 | On narrow stages the reveal text can break in the middle of a word                                                                 | site/src/live/examples/reveal.ts:39 (demo setup)                    |     – |     0 | low      |
| D25 | The ink comparison begins partway through its loop when the demo is opened late, because it starts from page uptime                | site/src/live/examples/inks.ts:61 (demo setup)                      |     – |     0 | low      |
| D26 | Crossfading from Cycle to a brand with a nearly opposite hue makes the mock's hue snap mid-transition instead of sweeping smoothly | site/src/live/examples/retheme.ts:18 (THEME)                        |     6 |     2 | medium   |
| D27 | Pressing the already-selected Cycle option restarts its hue animation instead of leaving it running                                | site/src/live/examples/retheme.ts:156 (pick)                        |     8 |     1 | low      |
| D28 | Stopping the crossfade demo leaves its dots and switch button mounted                                                              | site/src/live/examples/crossfade.ts:52 (demo setup)                 |     – |     0 | medium   |
| D29 | A debugger seek on a paused stage leaves the crossfade dots and switch label stale                                                 | site/src/live/examples/crossfade.ts:94 (demo frame)                 |     – |     0 | medium   |
| D30 | Retheme's settle-on-blur fade cuts off the recorded brand and Disabled changes ahead of a rewind                                   | site/src/live/examples/retheme.ts:211 (demo frame options)          |     – |     0 | medium   |
| D31 | Stopping the inks demo leaves its swatch grid mounted in the root                                                                  | site/src/live/examples/inks.ts:37 (demo setup)                      |     – |     0 | medium   |
| D32 | Inks begins its swatch animation partway through, at an offset set by how long the page has been open                              | site/src/live/examples/inks.ts:61 (demo setup)                      |     – |     0 | low      |
| D33 | The ink comparison begins partway through its loop when the demo is opened late, because it starts from page uptime                | site/src/live/examples/inks.ts:61 (demo setup)                      |     – |     0 | low      |
