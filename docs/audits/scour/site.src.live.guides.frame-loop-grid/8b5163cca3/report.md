# site.src.live.guides.frame-loop-grid: saturation

Repeated blind reviews of the area `site.src.live.guides.frame-loop-grid` (2 files, 259 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.08. `skulkr scour report site.src.live.guides.frame-loop-grid` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.11 |    $0.03 |     0.9 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.13 |    $0.06 |     0.9 |
|   3 | codex  |        4 |   1 |        5 |   2 |   0 |        5.7 |    0.7 |     9.1% | $0.17 |    $0.08 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        14 |        5 |        5.9 |    0.9 |    15.8% |       – |
| all sources | Chao2     |        14 |        5 |        3.0 |    0.9 |    15.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                                                 | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing back exposes expired history on the next drag                                    | site/src/live/guides/scrubbing.ts:88 (frame callback)                 |     – |     0 | high     |
| D2  | The scrubber offers times before the mix was created.                                      | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     – |     0 | high     |
| D3  | Keyboard scrubbing snaps back to the live edge between keystrokes                          | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)      |     – |     0 | medium   |
| D4  | Scrubbing a paused demo moves the mix without updating the dots                            | site/src/live/guides/scrubbing.ts:85 (frame callback)                 |     – |     0 | medium   |
| D5  | Stopping the demo leaves its controls on a reused root                                     | site/src/live/guides/scrubbing.ts:57 (demo setup)                     |     – |     0 | low      |
| D6  | A hop clicked before the first frame can expire before it appears                          | site/src/live/guides/scrubbing.ts:64 (dot click handler)              |     – |     0 | low      |
| D7  | An interrupted drag can leave playback held after focus returns                            | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)     |     – |     0 | low      |
| D8  | Releasing the scrubber at its starting value can leave playback held.                      | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration) |     – |     0 | medium   |
| D9  | Keyboard scrubbing cannot advance through recorded hops.                                   | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     – |     0 | medium   |
| D10 | The recorded window keeps moving while the scrubber thumb is held.                         | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)  |     – |     0 | low      |
| D11 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale.            | site/src/live/guides/scrubbing.ts:116 (demo frame registration)       |     – |     0 | medium   |
| D12 | The frame comparison runs three independent playback clocks                                | site/src/live/guides/frame-loop-grid.ts:55 (demo setup)               |     1 |     3 | medium   |
| D13 | The pose-rate readout can stay above zero indefinitely at rate zero                        | site/src/live/guides/frame-loop-grid.ts:122 (count)                   |     1 |     3 | medium   |
| D14 | Releasing the scrubber while the demo is paused hides the recorded future                  | site/src/live/guides/scrubbing.ts:77 (timeline released callback)     |     1 |     3 | medium   |
| D15 | Clicking a dot during a panel hold can hide history before the cue runs                    | site/src/live/guides/scrubbing.ts:73 (dot click handler)              |     1 |     1 | low      |
| D16 | The pose counter samples during sync and can misreport the poses the guide actually draws. | site/src/live/guides/frame-loop-grid.ts:116 (count)                   |     3 |     1 | low      |
