# site.src.live.examples.reveal: saturation

Repeated blind reviews of the area `site.src.live.examples.reveal` (2 files, 128 lines) at the frozen commit
`446934d9c7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report site.src.live.examples.reveal` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.13 |    $0.03 |     1.1 |
|   2 | codex  |        4 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.11 |    $0.05 |     0.9 |
|   3 | codex  |        4 |   1 |        6 |   3 |   0 |        8.0 |    2.0 |    16.7% | $0.10 |    $0.06 |     0.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       11 |       15.2 |    4.2 |    21.0% |       – |
| all sources | Chao2     |         6 |       11 |        3.0 |    4.2 |    21.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                  | where                                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------|---------------------------------------------------------------------|------:|------:|----------|
| D1  | A hovering card moves its own hit target away from the pointer          | site/src/live/examples/glow.ts:53 (demo frame callback)             |     – |     0 | medium   |
| D2  | The reveal stops repeating when a pass is retired before coast          | site/src/live/examples/reveal.ts:59 (play)                          |     – |     0 | medium   |
| D3  | The reveal does not rearm a replayed pass after a seek                  | site/src/live/examples/reveal.ts:59 (play)                          |     – |     0 | medium   |
| D4  | The reveal can finish before a delayed first frame observes its letters | site/src/live/examples/reveal.ts:48 (play)                          |     – |     0 | low      |
| D5  | The reveal stays visible when focus is lost during its frozen hold.     | site/src/live/examples/reveal.ts:65 (demo frame registration)       |     – |     0 | medium   |
| D6  | Stopping the glow demo leaves its card row in the supplied root         | site/src/live/examples/glow.ts:22 (demo setup)                      |     1 |     3 | low      |
| D7  | Stopping the reveal demo leaves its text in the supplied root           | site/src/live/examples/reveal.ts:38 (demo setup)                    |     1 |     3 | low      |
| D8  | The reveal can wrap in the middle of a word                             | site/src/live/examples/reveal.ts:39 (demo setup)                    |     1 |     3 | low      |
| D9  | Glow's seek history omits the pointer input that drives the animation   | site/src/live/examples/glow.ts:48 (demo setup)                      |     1 |     1 | medium   |
| D10 | Reveal can show the full phrase before the first animation frame.       | site/src/live/examples/reveal.ts:41 (demo setup)                    |     2 |     1 | low      |
| D11 | Ending one touch clears the glow for a second touch still on a card     | site/src/live/examples/glow.ts:40 (demo setup pointerleave handler) |     3 |     1 | low      |
