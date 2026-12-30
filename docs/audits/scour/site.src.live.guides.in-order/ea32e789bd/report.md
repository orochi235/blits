# site.src.live.guides.in-order: saturation

Repeated blind reviews of the area `site.src.live.guides.in-order` (2 files, 297 lines) at the frozen commit
`ea32e789bd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.22. `skulkr ledger report site.src.live.guides.in-order` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.27 |    $0.13 |     1.9 |
|   2 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.25 |    $0.17 |     1.6 |
|   3 | codex  |        2 |   0 |        3 |   1 |   1 |        3.0 |    0.0 |     8.3% | $0.27 |    $0.26 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        11 |        8 |        8.5 |    0.5 |     8.7% |       – |
| all sources | Chao2     |        11 |        8 |        3.0 |    0.5 |     8.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                         | where                                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing back exposes expired history on the next drag                                                                                        | site/src/live/guides/scrubbing.ts:88 (frame callback)                  |     – |     0 | high     |
| D2  | The scrubber offers times before the mix was created.                                                                                          | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | high     |
| D3  | Keyboard scrubbing snaps back to the live edge between keystrokes                                                                              | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)       |     – |     0 | medium   |
| D4  | Scrubbing a paused demo moves the mix without updating the dots                                                                                | site/src/live/guides/scrubbing.ts:85 (frame callback)                  |     – |     0 | medium   |
| D5  | Stopping the demo leaves its controls on a reused root                                                                                         | site/src/live/guides/scrubbing.ts:57 (demo setup)                      |     – |     0 | low      |
| D6  | A hop clicked before the first frame can expire before it appears                                                                              | site/src/live/guides/scrubbing.ts:64 (dot click handler)               |     – |     0 | low      |
| D7  | An interrupted drag can leave playback held after focus returns                                                                                | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)      |     – |     0 | low      |
| D8  | Releasing the scrubber at its starting value can leave playback held.                                                                          | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)  |     – |     0 | medium   |
| D9  | Keyboard scrubbing cannot advance through recorded hops.                                                                                       | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | medium   |
| D10 | The recorded window keeps moving while the scrubber thumb is held.                                                                             | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)   |     – |     0 | low      |
| D11 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale.                                                                | site/src/live/guides/scrubbing.ts:116 (demo frame registration)        |     – |     0 | medium   |
| D12 | Releasing the scrubber while the demo is paused hides the recorded future                                                                      | site/src/live/guides/scrubbing.ts:77 (timeline released callback)      |     – |     0 | medium   |
| D13 | Clicking a dot during a panel hold can hide history before the cue runs                                                                        | site/src/live/guides/scrubbing.ts:73 (dot click handler)               |     – |     0 | medium   |
| D14 | While the debug panel holds the mix, the report slider snaps back to the mix's position instead of staying where the user dragged it           | site/src/live/guides/in-order.ts:185 (onInput)                         |     – |     0 | medium   |
| D15 | Data loaded shrinks the scrub range even when the debug panel keeps the recording, so the scrubber hides recorded times it could still seek to | site/src/live/guides/in-order.ts:137 (onLoad)                          |     – |     0 | medium   |
| D16 | During playback, assistive technology gets only fragments of the report's text                                                                 | site/src/live/guides/in-order.ts:44 (typed)                            |     – |     0 | medium   |
| D17 | The typing effect exposes partial words to assistive technology                                                                                | site/src/live/guides/in-order.ts:43 (typed)                            |     – |     0 | low      |
| D18 | The report scrubber snaps back while the debug panel holds its mix                                                                             | site/src/live/guides/in-order.ts:185 (onInput)                         |     – |     0 | medium   |
| D19 | Data loaded cuts off the scrub range even when the debug panel's hold keeps the recorded future                                                | site/src/live/guides/in-order.ts:145 (onLoad)                          |     – |     0 | medium   |
| D20 | Data loaded can change a rewound mix held by the panel without recording the change                                                            | site/src/live/guides/in-order.ts:144 (onLoad)                          |     – |     0 | medium   |
| D21 | Copying the report can duplicate its revealed text                                                                                             | site/src/live/guides/in-order.ts:53 (typed)                            |     – |     0 | low      |
| D22 | Losing pointer capture can leave the in-order scrubber holding playback                                                                        | site/src/live/guides/in-order.ts:217 (end)                             |     – |     0 | low      |
| D23 | Each keyboard edit of the in-order range resumes playback instead of keeping the scrub held                                                    | site/src/live/guides/in-order.ts:214 (range change handler)            |     – |     0 | medium   |
| D24 | Grabbing the in-order scrubber thumb does not hold playback until the first input event arrives                                                | site/src/live/guides/in-order.ts:204 (pointerdown handler)             |     – |     0 | low      |
| D25 | The Effects in order slider queues seeks that override the panel's inspection position                                                         | site/src/live/guides/in-order.ts:182 (demo)                            |     1 |     3 | medium   |
| D26 | A committed range adjustment can leave either guide paused indefinitely                                                                        | site/src/live/guides/scrubbing.ts:78 (demo)                            |     1 |     1 | low      |
| D27 | Repeated activation of a dot can move a hop button out of the demo                                                                             | site/src/live/guides/scrubbing.ts:73 (dot click handler)               |     2 |     2 | medium   |
| D28 | The frame comparison runs three independent playback clocks                                                                                    | site/src/live/guides/frame-loop-grid.ts:55 (demo setup)                |     – |     0 | medium   |
| D29 | The pose-rate readout can stay above zero indefinitely at rate zero                                                                            | site/src/live/guides/frame-loop-grid.ts:122 (count)                    |     – |     0 | medium   |
| D30 | The pose counter samples during sync and can misreport the poses the guide actually draws.                                                     | site/src/live/guides/frame-loop-grid.ts:116 (count)                    |     – |     0 | low      |
| D31 | The frame-loop comparison changes its two clocks at different timestamps, so the compared lanes can drift apart                                | site/src/live/guides/frame-loop-grid.ts:58 (demo setup and rate input) |     – |     0 | medium   |
| D32 | The capped lane still does drawing work at the display frame rate instead of at its capped rate                                                | site/src/live/guides/frame-loop-grid.ts:117 (count and paint)          |     – |     0 | medium   |
| D33 | The grid readout can credit a seek as a playback pose at rate zero                                                                             | site/src/live/guides/frame-loop-grid.ts:117 (count)                    |     – |     0 | low      |
| D34 | Once the two clocks' rates have split, the rate slider cannot apply its displayed rate to both of them                                         | site/src/live/guides/frame-loop-grid.ts:111 (rate input handler)       |     – |     0 | low      |
| D35 | Focus settling bypasses the capped lane's frame cap                                                                                            | site/src/live/guides/frame-loop-grid.ts:153 (demo frame setup)         |     – |     0 | low      |
