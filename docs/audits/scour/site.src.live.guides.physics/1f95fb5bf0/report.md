# site.src.live.guides.physics: saturation

Repeated blind reviews of the area `site.src.live.guides.physics` (3 files, 291 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report site.src.live.guides.physics` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.21 |    $0.04 |     2.3 |
|   2 | codex  |        7 |   6 |       11 |   9 |   2 |       21.1 |   10.1 |    47.9% | $0.22 |    $0.04 |     1.8 |
|   3 | codex  |        8 |   2 |       13 |   6 |   6 |       15.0 |    2.0 |    14.3% | $0.31 |    $0.06 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       14 |       18.1 |    4.1 |    21.8% |       – |
| all sources | Chao2     |         6 |       14 |        3.0 |    4.1 |    21.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                                 | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing back exposes expired history on the next drag                                             | site/src/live/guides/scrubbing.ts:88 (frame callback)                 |     – |     0 | high     |
| D2  | The scrubber offers times before the mix was created.                                               | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     – |     0 | high     |
| D3  | Keyboard scrubbing snaps back to the live edge between keystrokes                                   | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)      |     – |     0 | medium   |
| D4  | Scrubbing a paused demo moves the mix without updating the dots                                     | site/src/live/guides/scrubbing.ts:85 (frame callback)                 |     1 |     2 | medium   |
| D5  | Stopping the demo leaves its controls on a reused root                                              | site/src/live/guides/scrubbing.ts:57 (demo setup)                     |     – |     0 | low      |
| D6  | A hop clicked before the first frame can expire before it appears                                   | site/src/live/guides/scrubbing.ts:64 (dot click handler)              |     – |     0 | low      |
| D7  | An interrupted drag can leave playback held after focus returns                                     | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)     |     – |     0 | low      |
| D8  | Releasing the scrubber at its starting value can leave playback held.                               | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration) |     – |     0 | medium   |
| D9  | Keyboard scrubbing cannot advance through recorded hops.                                            | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     – |     0 | medium   |
| D10 | Rewinding the physics demo can leave the Tidy label out of sync with the blend target.              | site/src/live/guides/physics.ts:103 (Tidy click handler)              |     1 |     3 | medium   |
| D11 | The stage controls cover most of the Tidy button’s click target.                                    | site/src/live/guides/physics.ts:32 (demo setup)                       |     1 |     1 | medium   |
| D12 | Losing focus after a seek overwrites the physics demo’s recorded future.                            | site/src/live/guides/physics.ts:133 (demo frame registration)         |     1 |     1 | medium   |
| D13 | Repeated gusts can push boxes over the walls and out of the demo.                                   | site/src/live/guides/physics.ts:105 (canvas click handler)            |     1 |     2 | medium   |
| D14 | Tidy rows omit a column when it fits exactly.                                                       | site/src/live/guides/physics-spots.ts:17 (spotsFor)                   |     2 |     2 | low      |
| D15 | The temporary blur fade changes the Tidy button label.                                              | site/src/live/guides/physics.ts:97 (tidy)                             |     2 |     2 | low      |
| D16 | Keyboard users cannot trigger a gust.                                                               | site/src/live/guides/physics.ts:105 (demo setup)                      |     2 |     1 | medium   |
| D17 | Seeking from the panel while the stage is paused leaves the physics demo showing its previous pose. | site/src/live/guides/physics.ts:110 (animation frame registration)    |     2 |     2 | medium   |
| D18 | Resizing the paused physics demo stretches the boxes.                                               | site/src/live/guides/physics.ts:114 (animation frame)                 |     2 |     1 | low      |
| D19 | The recorded window keeps moving while the scrubber thumb is held.                                  | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)  |     2 |     2 | low      |
| D20 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale.                     | site/src/live/guides/scrubbing.ts:116 (demo frame registration)       |     3 |     1 | medium   |
| D21 | A gust accepted before the first frame can expire without pushing anything.                         | site/src/live/guides/physics.ts:105 (canvas click handler)            |     3 |     1 | low      |
