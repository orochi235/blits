# site.src.live.examples.light-board: saturation

Repeated blind reviews of the area `site.src.live.examples.light-board` (5 files, 996 lines) at the frozen commit
`4654ccb7d3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.27. `skulkr scour report site.src.live.examples.light-board` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.34 |    $0.03 |     2.8 |
|   2 | codex  |       10 |   3 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.32 |    $0.05 |     2.3 |
|   3 | codex  |        7 |   0 |       15 |   7 |   4 |       19.1 |    4.1 |    16.5% | $0.31 |    $0.06 |     2.5 |
|   4 | codex  |        5 |   5 |       20 |  12 |   4 |       33.5 |   13.5 |    30.7% | $0.55 |    $0.08 |     2.9 |
|   5 | codex  |        4 |   0 |       20 |   8 |   8 |       23.2 |    3.2 |    14.8% | $0.44 |    $0.10 |     1.8 |
|   6 | codex  |        5 |   1 |       21 |   9 |   4 |       29.4 |    8.4 |    18.6% | $0.51 |    $0.12 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         9 |       33 |        6.0 |    9.4 |    17.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                              | where                                                                                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Rewinding the running light board can discard the recorded show ahead                                               | site/src/live/examples/light-board.ts:351 (start frame callback)                                               |     – |     0 | medium   |
| D2  | The light board's playback mode does not rewind with its voices                                                     | site/src/live/examples/light-board.ts:228 (start)                                                              |     – |     0 | medium   |
| D3  | Starting the light board show twice can skip the upcoming look                                                      | site/src/live/examples/light-board.ts:295 (Run the show click handler)                                         |     – |     0 | low      |
| D4  | Light-board CPU and GPU paths composite over different intermediate colors                                          | site/src/live/examples/light-board.ts:334 (CPU draw callback)                                                  |     – |     0 | low      |
| D5  | Keyboard swaps remove focus from the stack-order controls                                                           | site/src/live/examples/stack-order.ts:209 (drawOrder)                                                          |     – |     0 | medium   |
| D6  | Each stack-order rebuild leaves two hidden animated mixes attached                                                  | site/src/live/examples/stack-order.ts:324 (rebuild)                                                            |     3 |     1 | medium   |
| D7  | Light-board look buttons can lose the selected look within the seek window                                          | site/src/live/examples/light-board.ts:246 (take)                                                               |     – |     0 | medium   |
| D8  | Parked light-board cues keep the Run the show button pressed in manual mode                                         | site/src/live/examples/light-board.ts:270 (ahead)                                                              |     – |     0 | low      |
| D9  | Rapid look changes exceed the spot stack capacity.                                                                  | site/src/live/examples/light-board.ts:39 (BOARD)                                                               |     – |     0 | medium   |
| D10 | A paused board retains every look cued during the pause.                                                            | site/src/live/examples/light-board.ts:244 (take)                                                               |     – |     0 | medium   |
| D11 | Pausing can freeze a difference percentage from an earlier image.                                                   | site/src/live/examples/stack-order.ts:368 (frame callback)                                                     |     2 |     1 | low      |
| D12 | Rebuilding the discs releases the panel's transport hold.                                                           | site/src/live/examples/stack-order.ts:325 (rebuild)                                                            |     – |     0 | low      |
| D13 | The GPU rounds the difference map's grayscale down.                                                                 | site/src/live/examples/stack-order.ts:317 (diffFor)                                                            |     – |     0 | low      |
| D14 | Leaving the board window after a rewind cuts off recorded looks.                                                    | site/src/live/examples/light-board.ts:361 (start)                                                              |     – |     0 | medium   |
| D15 | Sequence maintains a separate frame-time origin                                                                     | site/src/live/examples/sequence.ts:86 (demo frame callback)                                                    |     – |     0 | low      |
| D16 | The sequence slider can seek before retained history and throw                                                      | site/src/live/examples/sequence.ts:77 (scrub input handler)                                                    |     – |     0 | medium   |
| D17 | The sequence slider moves without updating the bars while the stage is paused.                                      | site/src/live/examples/sequence.ts:75 (scrub input handler)                                                    |     – |     0 | medium   |
| D18 | Keyboard scrubbing skips the sequence endpoint.                                                                     | site/src/live/examples/sequence.ts:103 (demo frame)                                                            |     – |     0 | medium   |
| D19 | Making room for one incoming spot can cut off three spots that are still fading.                                    | site/src/live/examples/light-board-looks.ts:84 (room)                                                          |     1 |     3 | medium   |
| D20 | When the light board loses focus, it stops without settling its lights.                                             | site/src/live/examples/light-board.ts:268 (start)                                                              |     1 |     3 | medium   |
| D21 | The light board queues cues from inside its rendering loop.                                                         | site/src/live/examples/light-board.ts:259 (start frame callback)                                               |     1 |     1 | medium   |
| D22 | Light-board controls discard clicks while WebGPU initializes.                                                       | site/src/live/examples/light-board.ts:209 (start)                                                              |     1 |     2 | medium   |
| D23 | Seeking across an order or mode change restores mixes the stack-order demo no longer draws.                         | site/src/live/examples/stack-order.ts:339 (rebuild)                                                            |     1 |     3 | medium   |
| D24 | The stack-order Pause button ignores clicks during device initialization.                                           | site/src/live/examples/stack-order.ts:354 (start)                                                              |     1 |     2 | low      |
| D25 | The sequence keeps playing while the scrubber thumb is held.                                                        | site/src/live/examples/sequence.ts:89 (sequence input handlers)                                                |     1 |     1 | medium   |
| D26 | Cancelled future looks displace the spots that should crossfade.                                                    | site/src/live/examples/light-board-looks.ts:76 (leave)                                                         |     1 |     3 | medium   |
| D27 | The sequence advances once when initialized on an already paused stage.                                             | site/src/live/examples/sequence.ts:102 (sequence frame registration)                                           |     1 |     2 | low      |
| D28 | The live GPU demos continue drawing to a lost device.                                                               | site/src/live/examples/light-board.ts:216 (start)                                                              |     1 |     2 | medium   |
| D29 | A look with no fixtures can hang automatic playback.                                                                | site/src/live/examples/light-board-looks.ts:110 (read)                                                         |     2 |     1 | low      |
| D30 | Asynchronous canvas setup failures bypass demo cleanup.                                                             | site/src/live/examples/light-board.ts:192 (demo setup), site/src/live/examples/stack-order.ts:249 (demo setup) |     2 |     1 | medium   |
| D31 | The sequence comment misstates the relationship between the last two bars.                                          | site/src/live/examples/sequence.ts:48 (demo setup)                                                             |     2 |     1 | low      |
| D32 | Rapid loop switches fade the dots toward transparent                                                                | site/src/live/examples/crossfade.ts:78 (switch click handler)                                                  |     – |     0 | medium   |
| D33 | A hovering card moves its own hit target away from the pointer                                                      | site/src/live/examples/glow.ts:53 (demo frame callback)                                                        |     – |     0 | medium   |
| D34 | Stopping the glow demo leaves its card row in the supplied root                                                     | site/src/live/examples/glow.ts:22 (demo setup)                                                                 |     – |     0 | low      |
| D35 | Glow's seek history omits the pointer input that drives the animation                                               | site/src/live/examples/glow.ts:48 (demo setup)                                                                 |     – |     0 | medium   |
| D36 | Ending one touch clears the glow for a second touch still on a card                                                 | site/src/live/examples/glow.ts:40 (demo setup pointerleave handler)                                            |     – |     0 | low      |
| D37 | A pointer entering a card before the first draw makes the card snap to full lift instead of easing up               | site/src/live/examples/glow.ts:64 (demo setup)                                                                 |     – |     0 | low      |
| D38 | Dragging a touch from one glow card to another leaves the first card highlighted                                    | site/src/live/examples/glow.ts:48 (demo pointer handlers)                                                      |     – |     0 | low      |
| D39 | Hover glow's debug history replays the current pointer input instead of the pointer input recorded at that time     | site/src/live/examples/glow.ts:48 (demo setup)                                                                 |     – |     0 | medium   |
| D40 | Starting the light show after a pause schedules its looks against the wrong clock                                   | site/src/live/examples/light-board-looks.ts:61 (take)                                                          |     4 |     1 | medium   |
| D41 | A debugger seek leaves the light board frozen while the page's outer Pause is active                                | site/src/live/examples/light-board.ts:265 (start)                                                              |     4 |     3 | medium   |
| D42 | Stack-order never retires replaced mixes while playback is paused, so they accumulate                               | site/src/live/examples/stack-order.ts:387 (retire)                                                             |     4 |     3 | medium   |
| D43 | Rebuilding while the stage is held clears the new GPU grids without drawing them, leaving a blank canvas            | site/src/live/examples/stack-order.ts:409 (rebuild)                                                            |     4 |     3 | medium   |
| D44 | Each sequence loop lap restores the opening rate, overriding the current speed                                      | site/src/live/examples/sequence.ts:168 (frame callback)                                                        |     4 |     3 | medium   |
| D45 | An automatically scheduled spot can still brighten after the operator selects Blackout                              | site/src/live/examples/light-board-looks.ts:88 (leave)                                                         |     6 |     1 | medium   |
| D46 | Stopping the inks demo leaves its swatch grid mounted in the root                                                   | site/src/live/examples/inks.ts:37 (demo setup)                                                                 |     – |     0 | medium   |
| D47 | Inks begins its swatch animation partway through, at an offset set by how long the page has been open               | site/src/live/examples/inks.ts:61 (demo setup)                                                                 |     – |     0 | low      |
| D48 | The ink comparison begins partway through its loop when the demo is opened late, because it starts from page uptime | site/src/live/examples/inks.ts:61 (demo setup)                                                                 |     – |     0 | low      |
| D49 | The reveal stops repeating when a pass is retired before coast                                                      | site/src/live/examples/reveal.ts:59 (play)                                                                     |     – |     0 | medium   |
| D50 | The reveal does not rearm a replayed pass after a seek                                                              | site/src/live/examples/reveal.ts:59 (play)                                                                     |     – |     0 | medium   |
| D51 | The reveal can finish before a delayed first frame observes its letters                                             | site/src/live/examples/reveal.ts:48 (play)                                                                     |     – |     0 | low      |
| D52 | The reveal stays visible when focus is lost during its frozen hold.                                                 | site/src/live/examples/reveal.ts:65 (demo frame registration)                                                  |     – |     0 | medium   |
| D53 | Stopping the reveal demo leaves its text in the supplied root                                                       | site/src/live/examples/reveal.ts:38 (demo setup)                                                               |     – |     0 | low      |
| D54 | The reveal can wrap in the middle of a word                                                                         | site/src/live/examples/reveal.ts:39 (demo setup)                                                               |     – |     0 | low      |
| D55 | Reveal can show the full phrase before the first animation frame.                                                   | site/src/live/examples/reveal.ts:41 (demo setup)                                                               |     – |     0 | low      |
| D56 | On narrow stages the reveal text can break in the middle of a word                                                  | site/src/live/examples/reveal.ts:39 (demo setup)                                                               |     – |     0 | low      |
