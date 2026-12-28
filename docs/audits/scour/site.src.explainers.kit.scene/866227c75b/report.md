# site.src.explainers.kit.scene: saturation

Repeated blind reviews of the area `site.src.explainers.kit.scene` (8 files, 1000 lines) at the frozen commit
`866227c75b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D64 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.38. `skulkr ledger report site.src.explainers.kit.scene` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   1 |        2 |   2 |   0 |          – |      – |        – | $0.37 |    $0.18 |     2.9 |
|   2 | codex  |        4 |   3 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.47 |    $0.17 |     4.0 |
|   3 | codex  |        2 |   0 |        6 |   5 |   0 |       12.7 |    6.7 |    50.0% | $0.35 |    $0.20 |     3.1 |
|   4 | codex  |        5 |   2 |       10 |   9 |   0 |       37.0 |   27.0 |    63.9% | $0.39 |    $0.16 |     3.2 |
|   5 | codex  |        2 |   0 |       10 |   8 |   1 |       21.2 |   11.2 |    50.2% | $0.36 |    $0.19 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        17 |       35 |      194.1 |  159.1 |    41.5% |       – |
| all sources | Chao2     |        17 |       35 |        5.0 |  159.1 |    41.5% |       – |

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
| D12 | Number-line tick generation can draw several labels at exactly the same position                                                                | site/src/explainers/kit/draw.ts:87 (numberLine)     |     – |     0 | low      |
| D13 | Canvas color lookup can return inherited properties instead of CSS colors                                                                       | site/src/explainers/kit/ink.ts:41 (readInk)         |     – |     0 | low      |
| D14 | Ledger columns can show inherited object members for values a voice never wrote                                                                 | site/src/explainers/kit/Ledger.tsx:69 (Ledger)      |     – |     0 | low      |
| D15 | The ledger displays live weights alongside poses faded toward rest.                                                                             | site/src/explainers/kit/Ledger.tsx:66 (Ledger)      |     – |     0 | medium   |
| D16 | Ledger formatting can call inherited Object methods as formatters                                                                               | site/src/explainers/kit/Ledger.tsx:18 (Ledger)      |     – |     0 | low      |
| D17 | Ledger toggle rows discard additional voices with the same name                                                                                 | site/src/explainers/kit/Ledger.tsx:93 (rows)        |     – |     0 | low      |
| D18 | The ledger ignores literal CSS voice colors                                                                                                     | site/src/explainers/kit/Ledger.tsx:54 (Ledger)      |     – |     0 | low      |
| D19 | A nonlinear number line draws the rest marker and the bar origin in the wrong place                                                             | site/src/explainers/kit/draw.ts:50 (numberLine)     |     – |     0 | low      |
| D20 | A shallow number-line panel overlaps its rows with the axis labels                                                                              | site/src/explainers/kit/draw.ts:31 (numberLine)     |     – |     0 | medium   |
| D21 | A large number-line domain can freeze the canvas and page                                                                                       | site/src/explainers/kit/draw.ts:40 (numberLine)     |     – |     0 | low      |
| D22 | Dashed traces lose their dash cadence on sloped series                                                                                          | site/src/explainers/kit/draw.ts:173 (trace)         |     – |     0 | low      |
| D23 | ticksFor can return more ticks than its stated maximum                                                                                          | site/src/explainers/kit/draw.ts:33 (ticksFor)       |     – |     0 | low      |
| D24 | After a debugger seek, the ledger combines cached poses with weights from a different frame                                                     | site/src/explainers/kit/Ledger.tsx:71 (Ledger)      |     – |     0 | low      |
| D25 | Large negative overshoots clip the State explainer's numeric readout.                                                                           | site/src/explainers/kit/draw.ts:127 (numberLine)    |     – |     0 | medium   |
| D26 | Number-line ticks are drawn at different positions than the values they represent.                                                              | site/src/explainers/kit/draw.ts:85 (numberLine)     |     – |     0 | low      |
| D27 | Number-line tick generation produces more ticks than the requested maximum                                                                      | site/src/explainers/kit/draw.ts:34 (ticksFor)       |     – |     0 | low      |
| D28 | The Home tint track displays hue changes before and after they occur                                                                            | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     – |     0 | low      |
| D29 | Dashed traces show false gaps at sharp turns within a dash                                                                                      | site/src/explainers/kit/draw.ts:224 (trace)         |     – |     0 | low      |
| D30 | A small diagonal finger movement can discard a timeline tap                                                                                     | site/src/explainers/kit/Timeline.tsx:124 (Timeline) |     – |     0 | low      |
| D31 | Screen readers cannot read the Score timeline's track names                                                                                     | site/src/explainers/kit/Timeline.tsx:69 (Timeline)  |     – |     0 | low      |
| D32 | A late-starting voice can plot its constant color instead of its changing color                                                                 | site/src/explainers/kit/courses.ts:86 (coursesOver) |     – |     0 | low      |
| D33 | Timeline sampling publishes temporary mixes to the debug registry.                                                                              | site/src/explainers/kit/courses.ts:34 (coursesOver) |     – |     0 | medium   |
| D34 | A shortened final sample biases which channel value fills a gap.                                                                                | site/src/explainers/kit/courses.ts:152 (held)       |     – |     0 | low      |
| D35 | The timeline depicts a switched-off Home voice at full weight.                                                                                  | site/src/explainers/kit/courses.ts:103 (tracksOf)   |     – |     0 | medium   |
| D36 | A short color change that was sampled can still vanish from the timeline's color band                                                           | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     – |     0 | low      |
| D37 | Lamp halos are drawn smaller on high-density displays                                                                                           | site/src/explainers/kit/draw.ts:276 (lamp)          |     – |     0 | low      |
| D38 | Played color bands paint translucent colors twice, so they show darker or more opaque than they should                                          | site/src/explainers/kit/Timeline.tsx:172 (Timeline) |     – |     0 | low      |
| D39 | The number-line axis collapses or reverses when the viewport is narrow                                                                          | site/src/explainers/kit/draw.ts:66 (numberLine)     |     – |     0 | low      |
| D40 | The timeline slider's key handler intercepts Ctrl+Home and Ctrl+End, which belong to the document                                               | site/src/explainers/kit/Timeline.tsx:79 (Timeline)  |     – |     0 | low      |
| D41 | The timeline can merge distinct voices that share only a display name                                                                           | site/src/explainers/kit/courses.ts:102 (tracksOf)   |     – |     0 | medium   |
| D42 | Numeric tracks keep an old value across gaps even when a later sample is closer                                                                 | site/src/explainers/kit/courses.ts:124 (held)       |     – |     0 | low      |
| D43 | The track sampler omits the terminal frame of runs that end between frame ticks                                                                 | site/src/explainers/kit/courses.ts:29 (coursesOver) |     – |     0 | medium   |
| D44 | Voices with a constant color have no color band.                                                                                                | site/src/explainers/kit/courses.ts:74 (coursesOver) |     – |     0 | low      |
| D45 | Track samples can be plotted at times the player never reached.                                                                                 | site/src/explainers/kit/courses.ts:41 (coursesOver) |     – |     0 | medium   |
| D46 | Long runs can throw while choosing or drawing a numeric channel                                                                                 | site/src/explainers/kit/courses.ts:65 (coursesOver) |     – |     0 | low      |
| D47 | Turning every Home voice off still replays the entire run to draw a placeholder                                                                 | site/src/explainers/kit/courses.ts:95 (tracksOf)    |     – |     0 | low      |
| D48 | Track sampling briefly publishes mixes intended to stay private                                                                                 | site/src/explainers/kit/courses.ts:31 (coursesOver) |     – |     0 | low      |
| D49 | A diagonal touch scrub on the timeline can be canceled by page scrolling                                                                        | site/src/explainers/kit/Timeline.tsx:120 (Timeline) |     – |     0 | medium   |
| D50 | Offline track sampling writes host inputs on the live scene                                                                                     | site/src/explainers/kit/courses.ts:45 (coursesOver) |     – |     0 | medium   |
| D51 | The offline sampler runs the explainer on a frame-index clock                                                                                   | site/src/explainers/kit/courses.ts:44 (coursesOver) |     – |     0 | medium   |
| D52 | The number line clips row names at narrow widths                                                                                                | site/src/explainers/kit/draw.ts:112 (numberLine)    |     3 |     1 | low      |
| D53 | Toggling Pulse shifts the Home timeline's Tint band out of phase                                                                                | site/src/explainers/kit/courses.ts:35 (coursesOver) |     – |     0 | medium   |
| D54 | A second mouse button can keep the timeline scrubbing after the primary button is released                                                      | site/src/explainers/kit/Timeline.tsx:108 (Timeline) |     4 |     2 | low      |
| D55 | The timeline's accessible track description omits the channel labels                                                                            | site/src/explainers/kit/Timeline.tsx:199 (Timeline) |     – |     0 | low      |
| D56 | Course previews can plot a future frame at the end of a run                                                                                     | site/src/explainers/kit/courses.ts:46 (coursesOver) |     1 |     1 | medium   |
| D57 | A two-finger gesture on the timeline can seek and pause playback                                                                                | site/src/explainers/kit/Timeline.tsx:98 (Timeline)  |     – |     0 | low      |
| D58 | The Blend slider announces an empty list of tracks                                                                                              | site/src/explainers/kit/Timeline.tsx:68 (Timeline)  |     – |     0 | low      |
| D59 | A scene that slows its mix leaves the rest of the timeline unplotted                                                                            | site/src/explainers/kit/courses.ts:33 (coursesOver) |     – |     0 | medium   |
| D60 | A number line with one integer value draws no tick or marker                                                                                    | site/src/explainers/kit/draw.ts:69 (numberLine)     |     – |     0 | low      |
| D61 | Switching a voice from the keyboard drops focus from its checkbox                                                                               | site/src/explainers/kit/ledger-rows.ts:26 (rows)    |     – |     0 | medium   |
| D62 | The explainer kit uses an independent demo clock.                                                                                               | site/src/explainers/kit/scene.ts:3 (FRAME)          |     – |     0 | medium   |
| D63 | Scene options accept a listing choice the kit always overrides                                                                                  | site/src/explainers/kit/scene.ts:37 (Scene.options) |     – |     0 | low      |
| D64 | Explainers can remount with stale preferences after another tab changes them                                                                    | site/src/explainers/kit/prefs.ts:8 (readPref)       |     1 |     5 | medium   |
| D65 | Unsubscribing one preference registration can silence another with the same callback                                                            | site/src/explainers/kit/prefs.ts:35 (onPrefs)       |     – |     0 | low      |
| D66 | A same-tab iframe clearing sessionStorage discards an in-memory preference                                                                      | site/src/explainers/kit/prefs.ts:31 (onPrefs)       |     4 |     1 | low      |
| D67 | The timeline preview's offline sampling cannot follow the same seek path as the displayed mix, so its tracks can differ from what the mix shows | site/src/explainers/kit/courses.ts:34 (coursesOver) |     1 |     1 | medium   |
| D68 | Grouped tracks combine weights from different times when their courses have different sample grids                                              | site/src/explainers/kit/courses.ts:131 (tracksOf)   |     2 |     1 | low      |
| D69 | The color preview can choose a constant channel over one that turns on and off                                                                  | site/src/explainers/kit/courses.ts:87 (coursesOver) |     2 |     1 | low      |
| D70 | A color band continues past the last sample when the scene stops early                                                                          | site/src/explainers/kit/Timeline.tsx:150 (Timeline) |     2 |     1 | low      |
| D71 | The scene recorder is documented as probe-driven but also runs on hidden frames                                                                 | site/src/explainers/kit/scene.ts:47 (Scene.record)  |     4 |     1 | low      |
| D72 | The attachment hook promises setup on mixes that skip it                                                                                        | site/src/explainers/kit/scene.ts:55 (Scene.attach)  |     4 |     1 | low      |
