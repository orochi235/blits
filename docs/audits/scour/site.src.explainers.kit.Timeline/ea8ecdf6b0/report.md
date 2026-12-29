# site.src.explainers.kit.Timeline: saturation

Repeated blind reviews of the area `site.src.explainers.kit.Timeline` (3 files, 454 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.26. `skulkr ledger report site.src.explainers.kit.Timeline` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.26 |    $0.13 |     1.6 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.26 |    $0.26 |     1.6 |
|   3 | codex  |        2 |   0 |        2 |   0 |   0 |        2.0 |    0.0 |     0.0% | $0.22 |    $0.37 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        20 |       27 |      108.2 |   81.2 |    38.6% |       – |
| all sources | Chao2     |        20 |       27 |        3.0 |   81.2 |    38.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                          | where                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A secondary mouse press scrubs and pauses the explainer                                                                                         | site/src/explainers/kit/Timeline.tsx:90 (Timeline)  |     – |     0 | medium   |
| D2  | The timeline playhead and slider value can go past the end after a debugger seek                                                                | site/src/explainers/kit/Timeline.tsx:55 (Timeline)  |     – |     0 | medium   |
| D3  | Zero-weight voices draw a filled strip as though they contribute                                                                                | site/src/explainers/kit/Timeline.tsx:47 (Timeline)  |     – |     0 | low      |
| D4  | Timeline drags map pointer coordinates against a different box from the one used to draw the tracks.                                            | site/src/explainers/kit/Timeline.tsx:59 (msAt)      |     – |     0 | low      |
| D5  | Timeline gradients can omit the final color of a run                                                                                            | site/src/explainers/kit/Timeline.tsx:132 (Timeline) |     – |     0 | low      |
| D6  | The timeline drag mixes events from different pointers                                                                                          | site/src/explainers/kit/Timeline.tsx:84 (Timeline)  |     – |     0 | medium   |
| D7  | Announced slider time can exceed the slider maximum at End                                                                                      | site/src/explainers/kit/Timeline.tsx:70 (Timeline)  |     – |     0 | low      |
| D8  | Timeline tracks drop explicit CSS voice colors.                                                                                                 | site/src/explainers/kit/Timeline.tsx:111 (Timeline) |     – |     0 | low      |
| D9  | The timeline slider fails to support both pairs of arrow keys.                                                                                  | site/src/explainers/kit/Timeline.tsx:73 (Timeline)  |     – |     0 | low      |
| D10 | A timeline drag can stop short of the pointer's release position                                                                                | site/src/explainers/kit/Timeline.tsx:102 (Timeline) |     – |     0 | low      |
| D11 | A touch scrub can lose the drag when pointer capture moves from a track to the slider                                                           | site/src/explainers/kit/Timeline.tsx:132 (Timeline) |     – |     0 | medium   |
| D12 | The Home tint track displays hue changes before and after they occur                                                                            | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     – |     0 | low      |
| D13 | A small diagonal finger movement can discard a timeline tap                                                                                     | site/src/explainers/kit/Timeline.tsx:124 (Timeline) |     – |     0 | low      |
| D14 | Screen readers cannot read the Score timeline's track names                                                                                     | site/src/explainers/kit/Timeline.tsx:69 (Timeline)  |     – |     0 | low      |
| D15 | A late-starting voice can plot its constant color instead of its changing color                                                                 | site/src/explainers/kit/courses.ts:86 (coursesOver) |     – |     0 | low      |
| D16 | Timeline sampling publishes temporary mixes to the debug registry.                                                                              | site/src/explainers/kit/courses.ts:34 (coursesOver) |     – |     0 | medium   |
| D17 | A shortened final sample biases which channel value fills a gap.                                                                                | site/src/explainers/kit/courses.ts:152 (held)       |     – |     0 | low      |
| D18 | The timeline depicts a switched-off Home voice at full weight.                                                                                  | site/src/explainers/kit/courses.ts:103 (tracksOf)   |     – |     0 | medium   |
| D19 | A short color change that was sampled can still vanish from the timeline's color band                                                           | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     – |     0 | low      |
| D20 | Played color bands paint translucent colors twice, so they show darker or more opaque than they should                                          | site/src/explainers/kit/Timeline.tsx:172 (Timeline) |     – |     0 | low      |
| D21 | The timeline slider's key handler intercepts Ctrl+Home and Ctrl+End, which belong to the document                                               | site/src/explainers/kit/Timeline.tsx:79 (Timeline)  |     – |     0 | low      |
| D22 | The timeline can merge distinct voices that share only a display name                                                                           | site/src/explainers/kit/courses.ts:102 (tracksOf)   |     – |     0 | medium   |
| D23 | Numeric tracks keep an old value across gaps even when a later sample is closer                                                                 | site/src/explainers/kit/courses.ts:124 (held)       |     – |     0 | low      |
| D24 | The track sampler omits the terminal frame of runs that end between frame ticks                                                                 | site/src/explainers/kit/courses.ts:29 (coursesOver) |     – |     0 | medium   |
| D25 | Voices with a constant color have no color band.                                                                                                | site/src/explainers/kit/courses.ts:74 (coursesOver) |     – |     0 | low      |
| D26 | Track samples can be plotted at times the player never reached.                                                                                 | site/src/explainers/kit/courses.ts:41 (coursesOver) |     – |     0 | medium   |
| D27 | Long runs can throw while choosing or drawing a numeric channel                                                                                 | site/src/explainers/kit/courses.ts:65 (coursesOver) |     – |     0 | low      |
| D28 | Turning every Home voice off still replays the entire run to draw a placeholder                                                                 | site/src/explainers/kit/courses.ts:95 (tracksOf)    |     – |     0 | low      |
| D29 | Track sampling briefly publishes mixes intended to stay private                                                                                 | site/src/explainers/kit/courses.ts:31 (coursesOver) |     – |     0 | low      |
| D30 | A diagonal touch scrub on the timeline can be canceled by page scrolling                                                                        | site/src/explainers/kit/Timeline.tsx:120 (Timeline) |     – |     0 | medium   |
| D31 | Offline track sampling writes host inputs on the live scene                                                                                     | site/src/explainers/kit/courses.ts:45 (coursesOver) |     – |     0 | medium   |
| D32 | The offline sampler runs the explainer on a frame-index clock                                                                                   | site/src/explainers/kit/courses.ts:44 (coursesOver) |     – |     0 | medium   |
| D33 | Toggling Pulse shifts the Home timeline's Tint band out of phase                                                                                | site/src/explainers/kit/courses.ts:35 (coursesOver) |     – |     0 | medium   |
| D34 | A second mouse button can keep the timeline scrubbing after the primary button is released                                                      | site/src/explainers/kit/Timeline.tsx:108 (Timeline) |     – |     0 | low      |
| D35 | The timeline's accessible track description omits the channel labels                                                                            | site/src/explainers/kit/Timeline.tsx:199 (Timeline) |     – |     0 | low      |
| D36 | Course previews can plot a future frame at the end of a run                                                                                     | site/src/explainers/kit/courses.ts:46 (coursesOver) |     – |     0 | medium   |
| D37 | A two-finger gesture on the timeline can seek and pause playback                                                                                | site/src/explainers/kit/Timeline.tsx:98 (Timeline)  |     – |     0 | low      |
| D38 | The Blend slider announces an empty list of tracks                                                                                              | site/src/explainers/kit/Timeline.tsx:68 (Timeline)  |     – |     0 | low      |
| D39 | A scene that slows its mix leaves the rest of the timeline unplotted                                                                            | site/src/explainers/kit/courses.ts:33 (coursesOver) |     – |     0 | medium   |
| D40 | The timeline preview's offline sampling cannot follow the same seek path as the displayed mix, so its tracks can differ from what the mix shows | site/src/explainers/kit/courses.ts:34 (coursesOver) |     – |     0 | medium   |
| D41 | Grouped tracks combine weights from different times when their courses have different sample grids                                              | site/src/explainers/kit/courses.ts:131 (tracksOf)   |     – |     0 | low      |
| D42 | The color preview can choose a constant channel over one that turns on and off                                                                  | site/src/explainers/kit/courses.ts:87 (coursesOver) |     – |     0 | low      |
| D43 | A color band continues past the last sample when the scene stops early                                                                          | site/src/explainers/kit/Timeline.tsx:150 (Timeline) |     – |     0 | low      |
| D44 | A write to a solo placeholder changes what later events read from it                                                                            | site/src/explainers/kit/inert.ts:7 (inert)          |     – |     0 | low      |
| D45 | A second finger that lands outside the timeline does not end the scrub, so a two-finger gesture keeps scrubbing                                 | site/src/explainers/kit/Timeline.tsx:126 (Timeline) |     1 |     3 | medium   |
| D46 | Timeline channel curves keep showing the previous ledger subject after the subject changes                                                      | site/src/explainers/kit/courses.ts:58 (coursesOver) |     1 |     3 | medium   |
