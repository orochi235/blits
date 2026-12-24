# site.src.live.guides.debugging: saturation

Repeated blind reviews of the area `site.src.live.guides.debugging` (2 files, 277 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.53). The next defect should cost about $0.35. `skulkr scour report site.src.live.guides.debugging` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        2 |   2 |   0 |          – |      – |        – | $0.26 |    $0.13 |     1.5 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.22 |    $0.12 |     1.1 |
|   3 | codex  |        2 |   0 |        4 |   2 |   1 |        4.3 |    0.3 |    19.0% | $0.25 |    $0.18 |     1.2 |
|   4 | codex  |        2 |   1 |        5 |   2 |   2 |        5.8 |    0.8 |    13.3% | $0.28 |    $0.20 |     1.7 |
|   5 | codex  |        2 |   0 |        5 |   1 |   3 |        5.1 |    0.1 |     3.6% | $0.23 |    $0.25 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |        6 |        6.1 |    0.1 |     3.6% |       – |
| all sources | Chao2     |         8 |        6 |        5.0 |    0.1 |     3.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                          | where                                                                      | first | codex | severity |
|-----|---------------------------------------------------------------------------------|----------------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing back exposes expired history on the next drag                         | site/src/live/guides/scrubbing.ts:88 (frame callback)                      |     – |     0 | high     |
| D2  | The scrubber offers times before the mix was created.                           | site/src/live/guides/scrubbing.ts:88 (demo frame callback)                 |     – |     0 | high     |
| D3  | Keyboard scrubbing snaps back to the live edge between keystrokes               | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)           |     – |     0 | medium   |
| D4  | Scrubbing a paused demo moves the mix without updating the dots                 | site/src/live/guides/scrubbing.ts:85 (frame callback)                      |     – |     0 | medium   |
| D5  | Stopping the demo leaves its controls on a reused root                          | site/src/live/guides/scrubbing.ts:57 (demo setup)                          |     – |     0 | low      |
| D6  | A hop clicked before the first frame can expire before it appears               | site/src/live/guides/scrubbing.ts:64 (dot click handler)                   |     – |     0 | low      |
| D7  | An interrupted drag can leave playback held after focus returns                 | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)          |     – |     0 | low      |
| D8  | Releasing the scrubber at its starting value can leave playback held.           | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)      |     – |     0 | medium   |
| D9  | Keyboard scrubbing cannot advance through recorded hops.                        | site/src/live/guides/scrubbing.ts:88 (demo frame callback)                 |     – |     0 | medium   |
| D10 | The recorded window keeps moving while the scrubber thumb is held.              | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)       |     – |     0 | low      |
| D11 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale. | site/src/live/guides/scrubbing.ts:116 (demo frame registration)            |     – |     0 | medium   |
| D12 | Releasing the scrubber while the demo is paused hides the recorded future       | site/src/live/guides/scrubbing.ts:77 (timeline released callback)          |     – |     0 | medium   |
| D13 | Clicking a dot during a panel hold can hide history before the cue runs         | site/src/live/guides/scrubbing.ts:73 (dot click handler)                   |     1 |     4 | medium   |
| D14 | The panel button can keep offering to open an already mounted panel             | site/src/live/guides/debugging.ts:141 (demo setup)                         |     – |     0 | low      |
| D15 | The debugging readout clips its weight column on narrow screens.                | site/src/live/guides/debugging.ts:154 (demo frame)                         |     – |     0 | medium   |
| D16 | Stopping the debugging demo leaves its lamps and controls in the root           | site/src/live/guides/debugging.ts:59 (demo setup)                          |     – |     0 | low      |
| D17 | A panel seek while paused leaves the debugging guide's lamps and readout stale  | site/src/live/guides/debugging.ts:146 (demo setup)                         |     – |     0 | medium   |
| D18 | The voice readout can omit a newly queued Hop throughout its pending phase      | site/src/live/guides/debugging.ts:160 (paint)                              |     1 |     2 | low      |
| D19 | The debugging demo never recognizes the mounted panel                           | site/src/live/guides/debugging.ts:129 (panelOn)                            |     2 |     2 | medium   |
| D20 | The lamp controls can change the held pose without recording the change         | site/src/live/guides/debugging.ts:108 (Hop handler and idleButton handler) |     2 |     2 | medium   |
| D21 | Frame updates rewrite the debugging readout and clear any text selection in it  | site/src/live/guides/debugging.ts:171 (paint)                              |     4 |     1 | low      |
