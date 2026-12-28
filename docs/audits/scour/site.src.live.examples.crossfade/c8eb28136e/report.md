# site.src.live.examples.crossfade: saturation

Repeated blind reviews of the area `site.src.live.examples.crossfade` (4 files, 341 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.27. `skulkr ledger report site.src.live.examples.crossfade` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.24 |    $0.24 |     1.3 |
|   2 | codex  |        1 |   1 |        2 |   2 |   0 |        2.5 |    0.5 |    33.3% | $0.27 |    $0.26 |     1.6 |
|   3 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    33.3% | $0.22 |    $0.24 |     1.2 |
|   4 | codex  |        1 |   0 |        3 |   1 |   2 |        3.2 |    0.2 |     8.6% | $0.21 |    $0.31 |     1.1 |
|   5 | codex  |        2 |   2 |        5 |   3 |   2 |        6.8 |    1.8 |    32.1% | $0.20 |    $0.23 |     1.2 |
|   6 | codex  |        2 |   0 |        5 |   2 |   2 |        5.8 |    0.8 |    15.9% | $0.21 |    $0.27 |     1.2 |
|   7 | codex  |        1 |   0 |        5 |   2 |   2 |        5.9 |    0.9 |    15.0% | $0.17 |    $0.31 |     0.7 |
|   8 | codex  |        2 |   0 |        5 |   2 |   1 |        5.4 |    0.4 |    14.6% | $0.20 |    $0.34 |     1.1 |
|   9 | codex  |        2 |   2 |        7 |   4 |   1 |        9.7 |    2.7 |    26.9% | $0.25 |    $0.28 |     1.9 |
|  10 | codex  |        1 |   0 |        7 |   3 |   2 |        9.0 |    2.0 |    17.4% | $0.19 |    $0.31 |     1.3 |
|  11 | codex  |        2 |   2 |        9 |   5 |   2 |       14.7 |    5.7 |    27.2% | $0.31 |    $0.28 |     2.2 |
|  12 | codex  |        2 |   0 |        9 |   4 |   2 |       12.7 |    3.7 |    19.3% | $0.27 |    $0.30 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        4 |        4.4 |    0.4 |    21.4% |       – |
| all sources | Chao2     |        27 |       18 |       12.0 |    9.8 |    25.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                              | where                                                                | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1  | A hovering card moves its own hit target away from the pointer                                                      | site/src/live/examples/glow.ts:53 (demo frame callback)              |     – |     0 | medium   |
| D2  | Stopping the glow demo leaves its card row in the supplied root                                                     | site/src/live/examples/glow.ts:22 (demo setup)                       |     – |     0 | low      |
| D3  | Glow's seek history omits the pointer input that drives the animation                                               | site/src/live/examples/glow.ts:48 (demo setup)                       |     – |     0 | medium   |
| D4  | Ending one touch clears the glow for a second touch still on a card                                                 | site/src/live/examples/glow.ts:40 (demo setup pointerleave handler)  |     – |     0 | low      |
| D5  | A pointer entering a card before the first draw makes the card snap to full lift instead of easing up               | site/src/live/examples/glow.ts:64 (demo setup)                       |     – |     0 | low      |
| D6  | Dragging a touch from one glow card to another leaves the first card highlighted                                    | site/src/live/examples/glow.ts:48 (demo pointer handlers)            |     – |     0 | low      |
| D7  | Hover glow's debug history replays the current pointer input instead of the pointer input recorded at that time     | site/src/live/examples/glow.ts:48 (demo setup)                       |     – |     0 | medium   |
| D8  | The reveal stops repeating when a pass is retired before coast                                                      | site/src/live/examples/reveal.ts:59 (play)                           |     – |     0 | medium   |
| D9  | The reveal does not rearm a replayed pass after a seek                                                              | site/src/live/examples/reveal.ts:59 (play)                           |     – |     0 | medium   |
| D10 | The reveal can finish before a delayed first frame observes its letters                                             | site/src/live/examples/reveal.ts:48 (play)                           |     – |     0 | low      |
| D11 | The reveal stays visible when focus is lost during its frozen hold.                                                 | site/src/live/examples/reveal.ts:65 (demo frame registration)        |     – |     0 | medium   |
| D12 | Stopping the reveal demo leaves its text in the supplied root                                                       | site/src/live/examples/reveal.ts:38 (demo setup)                     |     – |     0 | low      |
| D13 | The reveal can wrap in the middle of a word                                                                         | site/src/live/examples/reveal.ts:39 (demo setup)                     |     – |     0 | low      |
| D14 | Reveal can show the full phrase before the first animation frame.                                                   | site/src/live/examples/reveal.ts:41 (demo setup)                     |     – |     0 | low      |
| D15 | On narrow stages the reveal text can break in the middle of a word                                                  | site/src/live/examples/reveal.ts:39 (demo setup)                     |     – |     0 | low      |
| D16 | A captured pen keeps highlighting the card where it first touched down                                              | site/src/live/examples/glow.ts:54 (demo setup)                       |     – |     0 | low      |
| D17 | Stopping the inks demo leaves its swatch grid mounted in the root                                                   | site/src/live/examples/inks.ts:37 (demo setup)                       |     – |     0 | medium   |
| D18 | Inks begins its swatch animation partway through, at an offset set by how long the page has been open               | site/src/live/examples/inks.ts:61 (demo setup)                       |     – |     0 | low      |
| D19 | The ink comparison begins partway through its loop when the demo is opened late, because it starts from page uptime | site/src/live/examples/inks.ts:61 (demo setup)                       |     – |     0 | low      |
| D20 | Rapid loop switches fade the dots toward transparent                                                                | site/src/live/examples/crossfade.ts:78 (switch click handler)        |     – |     0 | medium   |
| D21 | Stopping the crossfade demo leaves its dots and switch button mounted                                               | site/src/live/examples/crossfade.ts:52 (demo setup)                  |     – |     0 | medium   |
| D22 | A debugger seek on a paused stage leaves the crossfade dots and switch label stale                                  | site/src/live/examples/crossfade.ts:94 (demo frame)                  |     – |     0 | medium   |
| D23 | Hover glow turns off while the pointer is still over the raised card                                                | site/src/live/examples/glow.ts:38 (cardAt)                           |     1 |     2 | low      |
| D24 | Switching loops while paused accumulates silent voices                                                              | site/src/live/examples/crossfade.ts:85 (Switch button click handler) |     2 |     5 | medium   |
| D25 | Switching loops near the end of a crossfade briefly reduces the dots' opacity                                       | site/src/live/examples/crossfade.ts:85 (switch click handler)        |     3 |     3 | low      |
| D26 | Forced colors hide the crossfade's color transition                                                                 | site/src/live/examples/crossfade.ts:101 (paint)                      |     5 |     1 | medium   |
| D27 | A touch or pen drag that starts outside the card row cannot light a card                                            | site/src/live/examples/glow.ts:48 (demo setup)                       |     5 |     1 | low      |
| D28 | A raised glow card extends its own hover target into the surrounding gap                                            | site/src/live/examples/glow.ts:40 (cardAt)                           |     9 |     3 | medium   |
| D29 | Clicking the empty glow stage fails to pause or resume it                                                           | site/src/live/examples/glow.ts:57 (demo setup)                       |     9 |     1 | low      |
| D30 | A touch dragged from the stage padding onto a card never lights it                                                  | site/src/live/examples/glow.ts:57 (demo setup)                       |    11 |     2 | low      |
| D31 | Hover Glow releases pointer capture held by sibling controls                                                        | site/src/live/examples/glow.ts:58 (demo setup)                       |    11 |     1 | low      |
