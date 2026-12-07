# site.src.live.examples.stack-order: saturation

Repeated blind reviews of the area `site.src.live.examples.stack-order` (3 files, 999 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (11.7%). The next defect should cost about $0.17. `skulkr scour report site.src.live.examples.stack-order` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     1.7 |
|   2 | codex  |       11 |   4 |       15 |   8 |   7 |       17.3 |    2.3 |    13.2% | $0.28 |    $0.04 |     2.3 |
|   3 | codex  |       13 |   3 |       18 |   7 |   5 |       21.3 |    3.3 |    11.7% | $0.22 |    $0.04 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       21.3 |    3.3 |    11.7% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |    3.3 |    11.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                      | where                                                                  | first | codex | severity |
|-----|-----------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Rapid Double hit presses silently discard flashes                           | site/src/live/examples/hit-flash.ts:151 (choose)                       |     1 |     3 | medium   |
| D2  | Double hit can throw before the first animation frame                       | site/src/live/examples/hit-flash.ts:192 (hit)                          |     1 |     3 | low      |
| D3  | Rewinding the running light board can discard the recorded show ahead       | site/src/live/examples/light-board.ts:351 (start frame callback)       |     1 |     3 | medium   |
| D4  | The light board's playback mode does not rewind with its voices             | site/src/live/examples/light-board.ts:228 (start)                      |     1 |     3 | medium   |
| D5  | Starting the light board show twice can skip the upcoming look              | site/src/live/examples/light-board.ts:295 (Run the show click handler) |     1 |     1 | low      |
| D6  | Light-board CPU and GPU paths composite over different intermediate colors  | site/src/live/examples/light-board.ts:334 (CPU draw callback)          |     1 |     1 | low      |
| D7  | Keyboard swaps remove focus from the stack-order controls                   | site/src/live/examples/stack-order.ts:209 (drawOrder)                  |     1 |     2 | medium   |
| D8  | Changing hit-flash modes leaves every old mix running on the transport      | site/src/live/examples/hit-flash.ts:147 (choose)                       |     1 |     3 | medium   |
| D9  | Each stack-order rebuild leaves two hidden animated mixes attached          | site/src/live/examples/stack-order.ts:324 (rebuild)                    |     1 |     3 | medium   |
| D10 | Light-board look buttons can lose the selected look within the seek window  | site/src/live/examples/light-board.ts:246 (take)                       |     1 |     2 | medium   |
| D11 | Parked light-board cues keep the Run the show button pressed in manual mode | site/src/live/examples/light-board.ts:270 (ahead)                      |     1 |     1 | low      |
| D12 | Rapid look changes exceed the spot stack capacity.                          | site/src/live/examples/light-board.ts:39 (BOARD)                       |     2 |     2 | medium   |
| D13 | A paused board retains every look cued during the pause.                    | site/src/live/examples/light-board.ts:244 (take)                       |     2 |     2 | medium   |
| D14 | Pausing can freeze a difference percentage from an earlier image.           | site/src/live/examples/stack-order.ts:368 (frame callback)             |     2 |     2 | low      |
| D15 | Rebuilding the discs releases the panel's transport hold.                   | site/src/live/examples/stack-order.ts:325 (rebuild)                    |     2 |     1 | low      |
| D16 | Auto can start partway through its first cycle.                             | site/src/live/examples/hit-flash.ts:229 (start)                        |     3 |     1 | medium   |
| D17 | The GPU rounds the difference map's grayscale down.                         | site/src/live/examples/stack-order.ts:317 (diffFor)                    |     3 |     1 | low      |
| D18 | Leaving the board window after a rewind cuts off recorded looks.            | site/src/live/examples/light-board.ts:361 (start)                      |     3 |     1 | medium   |
