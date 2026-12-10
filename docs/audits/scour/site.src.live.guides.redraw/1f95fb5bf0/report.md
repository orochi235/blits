# site.src.live.guides.redraw: saturation

Repeated blind reviews of the area `site.src.live.guides.redraw` (5 files, 881 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report site.src.live.guides.redraw` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.34 |    $0.07 |     3.3 |
|   2 | codex  |        4 |   1 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.35 |    $0.11 |     3.6 |
|   3 | codex  |        5 |   3 |        9 |   6 |   1 |       14.0 |    5.0 |    36.7% | $0.25 |    $0.10 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         3 |        9 |        3.0 |    5.0 |    36.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                                  | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Catch up advances the demo from a host-maintained clock                                             | site/src/live/guides/frame-loop.ts:140 (endHiddenPlay and catchHidden) |     1 |     3 | medium   |
| D2  | Selecting Catch up after returning can apply an already discarded gap                               | site/src/live/guides/frame-loop.ts:146 (catchHidden)                   |     1 |     3 | medium   |
| D3  | The typing effect exposes partial words to assistive technology                                     | site/src/live/guides/in-order.ts:43 (typed)                            |     1 |     1 | low      |
| D4  | A card's hover target moves beyond the stationary button                                            | site/src/live/guides/react-stage.tsx:174 (Card)                        |     1 |     1 | low      |
| D5  | A later change can be discarded by a draw earlier in the same browser frame                         | site/src/live/guides/redraw.ts:14 (request)                            |     1 |     2 | medium   |
| D6  | The hover effect can reappear after the pointer leaves during the focus fade.                       | site/src/live/guides/react-stage.tsx:197 (Card onPointerLeave)         |     2 |     1 | medium   |
| D7  | Pick up can retain catch-up time committed during the same hide                                     | site/src/live/guides/frame-loop.ts:184 (stopped)                       |     3 |     1 | low      |
| D8  | The report scrubber snaps back while the debug panel holds its mix                                  | site/src/live/guides/in-order.ts:185 (onInput)                         |     3 |     1 | low      |
| D9  | Rewinding a paused mix keeps the guide drawing indefinitely                                         | site/src/live/guides/frame-loop.ts:89 (idle)                           |     3 |     1 | medium   |
| D10 | Scrubbing back exposes expired history on the next drag                                             | site/src/live/guides/scrubbing.ts:88 (frame callback)                  |     – |     0 | high     |
| D11 | The scrubber offers times before the mix was created.                                               | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | high     |
| D12 | Keyboard scrubbing snaps back to the live edge between keystrokes                                   | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)       |     – |     0 | medium   |
| D13 | Scrubbing a paused demo moves the mix without updating the dots                                     | site/src/live/guides/scrubbing.ts:85 (frame callback)                  |     – |     0 | medium   |
| D14 | Stopping the demo leaves its controls on a reused root                                              | site/src/live/guides/scrubbing.ts:57 (demo setup)                      |     – |     0 | low      |
| D15 | A hop clicked before the first frame can expire before it appears                                   | site/src/live/guides/scrubbing.ts:64 (dot click handler)               |     – |     0 | low      |
| D16 | An interrupted drag can leave playback held after focus returns                                     | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)      |     – |     0 | low      |
| D17 | Releasing the scrubber at its starting value can leave playback held.                               | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)  |     – |     0 | medium   |
| D18 | Keyboard scrubbing cannot advance through recorded hops.                                            | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | medium   |
| D19 | Rewinding the physics demo can leave the Tidy label out of sync with the blend target.              | site/src/live/guides/physics.ts:103 (Tidy click handler)               |     – |     0 | medium   |
| D20 | The stage controls cover most of the Tidy button’s click target.                                    | site/src/live/guides/physics.ts:32 (demo setup)                        |     – |     0 | medium   |
| D21 | Losing focus after a seek overwrites the physics demo’s recorded future.                            | site/src/live/guides/physics.ts:133 (demo frame registration)          |     – |     0 | medium   |
| D22 | Repeated gusts can push boxes over the walls and out of the demo.                                   | site/src/live/guides/physics.ts:105 (canvas click handler)             |     – |     0 | medium   |
| D23 | Tidy rows omit a column when it fits exactly.                                                       | site/src/live/guides/physics-spots.ts:17 (spotsFor)                    |     – |     0 | low      |
| D24 | The temporary blur fade changes the Tidy button label.                                              | site/src/live/guides/physics.ts:97 (tidy)                              |     – |     0 | low      |
| D25 | Keyboard users cannot trigger a gust.                                                               | site/src/live/guides/physics.ts:105 (demo setup)                       |     – |     0 | medium   |
| D26 | Seeking from the panel while the stage is paused leaves the physics demo showing its previous pose. | site/src/live/guides/physics.ts:110 (animation frame registration)     |     – |     0 | medium   |
| D27 | Resizing the paused physics demo stretches the boxes.                                               | site/src/live/guides/physics.ts:114 (animation frame)                  |     – |     0 | low      |
| D28 | The recorded window keeps moving while the scrubber thumb is held.                                  | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)   |     – |     0 | low      |
| D29 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale.                     | site/src/live/guides/scrubbing.ts:116 (demo frame registration)        |     – |     0 | medium   |
| D30 | A gust accepted before the first frame can expire without pushing anything.                         | site/src/live/guides/physics.ts:105 (canvas click handler)             |     – |     0 | low      |
