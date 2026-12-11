# site.src.explainers.kit.Explainer: saturation

Repeated blind reviews of the area `site.src.explainers.kit.Explainer` (6 files, 883 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (20.0%). The next defect should cost about $0.15. `skulkr scour report site.src.explainers.kit.Explainer` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       16 |  16 |       16 |  16 |   0 |          – |      – |        – | $0.20 |    $0.01 |     2.0 |
|   2 | codex  |       18 |   6 |       22 |  10 |  12 |       24.1 |    2.1 |     8.7% | $0.20 |    $0.02 |     2.0 |
|   3 | codex  |       18 |   3 |       25 |   8 |   7 |       28.0 |    3.0 |     8.2% | $0.18 |    $0.02 |     1.9 |
|   4 | codex  |        6 |   3 |       29 |  12 |   6 |       38.0 |    9.0 |    15.5% | $0.39 |    $0.03 |     1.8 |
|   5 | codex  |        7 |   2 |       31 |  12 |   7 |       39.2 |    8.2 |    14.3% | $0.36 |    $0.04 |     1.7 |
|   6 | codex  |        7 |   4 |       35 |  15 |   8 |       46.7 |   11.7 |    17.2% | $0.52 |    $0.05 |     3.3 |
|   7 | codex  |        5 |   2 |       37 |  17 |   7 |       54.7 |   17.7 |    19.4% | $0.38 |    $0.06 |     1.8 |
|   8 | codex  |        8 |   3 |       41 |  19 |   8 |       60.7 |   19.7 |    20.0% | $0.41 |    $0.06 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       28.4 |   13.4 |    43.2% |       – |
| all sources | Chao2     |         8 |       41 |        8.0 |   19.7 |    20.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                                     | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | The explainer advances playback on a private animation clock                                         | site/src/explainers/kit/Explainer.tsx:214 (ExplainerBody) |     1 |     6 | high     |
| D2  | The main scene and twin run on separate clocks                                                       | site/src/explainers/kit/Explainer.tsx:115 (ExplainerBody) |     1 |     7 | medium   |
| D3  | Creating registered players during render leaks abandoned players                                    | site/src/explainers/kit/Explainer.tsx:109 (ExplainerBody) |     1 |     3 | medium   |
| D4  | The timeline drag mixes events from different pointers                                               | site/src/explainers/kit/Timeline.tsx:84 (Timeline)        |     1 |     4 | medium   |
| D5  | Shortening the score leaves its paused playhead beyond the new end                                   | site/src/explainers/kit/Explainer.tsx:210 (ExplainerBody) |     1 |     3 | medium   |
| D6  | A short forward scrub can book and play score audio                                                  | site/src/explainers/kit/Explainer.tsx:324 (ExplainerBody) |     1 |     3 | medium   |
| D7  | A paused canvas keeps the previous color scheme                                                      | site/src/explainers/kit/Explainer.tsx:256 (ExplainerBody) |     1 |     3 | medium   |
| D8  | Track visibility and repeat changes leave other mounted explainers out of date                       | site/src/explainers/kit/Explainer.tsx:147 (ExplainerBody) |     1 |     2 | low      |
| D9  | Announced slider time can exceed the slider maximum at End                                           | site/src/explainers/kit/Timeline.tsx:70 (Timeline)        |     1 |     2 | low      |
| D10 | A nonlinear number line draws the rest marker and the bar origin in the wrong place                  | site/src/explainers/kit/draw.ts:50 (numberLine)           |     1 |     1 | low      |
| D11 | A shallow number-line panel overlaps its rows with the axis labels                                   | site/src/explainers/kit/draw.ts:31 (numberLine)           |     1 |     1 | medium   |
| D12 | Reduced motion is sampled only at mount                                                              | site/src/explainers/kit/hooks.ts:5 (useReducedMotion)     |     1 |     3 | medium   |
| D13 | The global Space shortcut toggles playback after another control handles the key                     | site/src/explainers/kit/space.ts:22 (onKey)               |     1 |     3 | medium   |
| D14 | The Space shortcut steals spaces from plaintext editing hosts                                        | site/src/explainers/kit/space.ts:24 (onKey)               |     1 |     3 | low      |
| D15 | Focus loss fades the canvas poses while the scene and ledger stay at full weight                     | site/src/explainers/kit/Explainer.tsx:192 (ExplainerBody) |     1 |     3 | medium   |
| D16 | Pausing Score leaves already booked notes playing                                                    | site/src/explainers/kit/Explainer.tsx:283 (ExplainerBody) |     1 |     3 | medium   |
| D17 | A replacement scene draws the previous scene's frame                                                 | site/src/explainers/kit/Explainer.tsx:257 (ExplainerBody) |     2 |     2 | medium   |
| D18 | Once mode can stop before the mix reaches its announced end                                          | site/src/explainers/kit/Explainer.tsx:220 (ExplainerBody) |     2 |     3 | medium   |
| D19 | Course sampling creates unnamed mixes                                                                | site/src/explainers/kit/Explainer.tsx:122 (ExplainerBody) |     2 |     1 | low      |
| D20 | Holding Space after toggling a demo can scroll the page                                              | site/src/explainers/kit/space.ts:22 (onKey)               |     2 |     2 | low      |
| D21 | A large number-line domain can freeze the canvas and page                                            | site/src/explainers/kit/draw.ts:40 (numberLine)           |     2 |     3 | low      |
| D22 | Dashed traces lose their dash cadence on sloped series                                               | site/src/explainers/kit/draw.ts:173 (trace)               |     2 |     1 | low      |
| D23 | Twin settling uses the main scene's channel definitions.                                             | site/src/explainers/kit/Explainer.tsx:274 (ExplainerBody) |     3 |     1 | low      |
| D24 | Timeline tracks drop explicit CSS voice colors.                                                      | site/src/explainers/kit/Timeline.tsx:111 (Timeline)       |     3 |     1 | low      |
| D25 | The timeline slider fails to support both pairs of arrow keys.                                       | site/src/explainers/kit/Timeline.tsx:73 (Timeline)        |     3 |     1 | low      |
| D26 | The focus fade scales rendered poses outside the explainer mixes                                     | site/src/explainers/kit/settle.ts:89 (settled)            |     8 |     1 | medium   |
| D27 | The settle mix stops updating the display once its animation goes idle                               | site/src/explainers/kit/settle.ts:75 (useSettle)          |     – |     0 | low      |
| D28 | Settling detaches a channel's scale method from its receiver                                         | site/src/explainers/kit/settle.ts:90 (settled)            |     – |     0 | low      |
| D29 | Settling leaves the solo lamps lit                                                                   | site/src/explainers/kit/settle.ts:86 (settled)            |     – |     0 | medium   |
| D30 | Signal's lamps never settle on window blur                                                           | site/src/explainers/kit/settle.ts:93 (settled)            |     – |     0 | medium   |
| D31 | Settling ignores the weight threshold of a last channel                                              | site/src/explainers/kit/settle.ts:90 (settled)            |     – |     0 | medium   |
| D32 | A secondary mouse press scrubs and pauses the explainer                                              | site/src/explainers/kit/Timeline.tsx:90 (Timeline)        |     4 |     2 | medium   |
| D33 | The timeline can merge distinct voices that share only a display name                                | site/src/explainers/kit/courses.ts:102 (tracksOf)         |     – |     0 | medium   |
| D34 | Numeric tracks keep an old value across gaps even when a later sample is closer                      | site/src/explainers/kit/courses.ts:124 (held)             |     – |     0 | low      |
| D35 | The timeline playhead and slider value can go past the end after a debugger seek                     | site/src/explainers/kit/Timeline.tsx:55 (Timeline)        |     – |     0 | medium   |
| D36 | Zero-weight voices draw a filled strip as though they contribute                                     | site/src/explainers/kit/Timeline.tsx:47 (Timeline)        |     – |     0 | low      |
| D37 | The track sampler omits the terminal frame of runs that end between frame ticks                      | site/src/explainers/kit/courses.ts:29 (coursesOver)       |     – |     0 | medium   |
| D38 | Voices with a constant color have no color band.                                                     | site/src/explainers/kit/courses.ts:74 (coursesOver)       |     – |     0 | low      |
| D39 | Timeline drags map pointer coordinates against a different box from the one used to draw the tracks. | site/src/explainers/kit/Timeline.tsx:59 (msAt)            |     – |     0 | low      |
| D40 | Track samples can be plotted at times the player never reached.                                      | site/src/explainers/kit/courses.ts:41 (coursesOver)       |     – |     0 | medium   |
| D41 | Timeline gradients can omit the final color of a run                                                 | site/src/explainers/kit/Timeline.tsx:132 (Timeline)       |     – |     0 | low      |
| D42 | Long runs can throw while choosing or drawing a numeric channel                                      | site/src/explainers/kit/courses.ts:65 (coursesOver)       |     – |     0 | low      |
| D43 | Turning every Home voice off still replays the entire run to draw a placeholder                      | site/src/explainers/kit/courses.ts:95 (tracksOf)          |     – |     0 | low      |
| D44 | Track sampling briefly publishes mixes intended to stay private                                      | site/src/explainers/kit/courses.ts:31 (coursesOver)       |     – |     0 | low      |
| D45 | The timeline drag mixes events from different pointers                                               | site/src/explainers/kit/Timeline.tsx:84 (Timeline)        |     – |     0 | medium   |
| D46 | Announced slider time can exceed the slider maximum at End                                           | site/src/explainers/kit/Timeline.tsx:70 (Timeline)        |     – |     0 | low      |
| D47 | Timeline tracks drop explicit CSS voice colors.                                                      | site/src/explainers/kit/Timeline.tsx:111 (Timeline)       |     – |     0 | low      |
| D48 | The timeline slider fails to support both pairs of arrow keys.                                       | site/src/explainers/kit/Timeline.tsx:73 (Timeline)        |     – |     0 | low      |
| D49 | A debugger seek on the paused twin leaves the twin's stage showing its old frame                     | site/src/explainers/kit/Explainer.tsx:193 (ExplainerBody) |     4 |     1 | medium   |
| D50 | A paused canvas keeps its old pixel density after the device pixel ratio changes                     | site/src/explainers/kit/Explainer.tsx:208 (ExplainerBody) |     4 |     2 | low      |
| D51 | A timeline drag can stop short of the pointer's release position                                     | site/src/explainers/kit/Timeline.tsx:102 (Timeline)       |     4 |     1 | low      |
| D52 | Shift+Space toggles a demo instead of scrolling the page back up                                     | site/src/explainers/kit/space.ts:23 (onKey)               |     5 |     1 | low      |
| D53 | Number-line tick generation produces more ticks than the requested maximum                           | site/src/explainers/kit/draw.ts:34 (ticksFor)             |     5 |     1 | low      |
| D54 | Boomerang playback keeps requesting reverse seeks while the debugger holds the mix                   | site/src/explainers/kit/Explainer.tsx:198 (ExplainerBody) |     6 |     1 | medium   |
| D55 | A debugger seek on the main side can also move the twin                                              | site/src/explainers/kit/Explainer.tsx:221 (ExplainerBody) |     6 |     2 | medium   |
| D56 | Home's timeline still draws a voice that has been switched off as if it contributes                  | site/src/explainers/kit/Explainer.tsx:154 (ExplainerBody) |     6 |     1 | medium   |
| D57 | A batched visibility update can leave playback stuck in the previous intersection state              | site/src/explainers/kit/hooks.ts:86 (useVisible)          |     6 |     1 | low      |
| D58 | A touch scrub can lose the drag when pointer capture moves from a track to the slider                | site/src/explainers/kit/Timeline.tsx:132 (Timeline)       |     7 |     2 | medium   |
| D59 | Resuming the twin from the debug panel leaves its playback loop stopped                              | site/src/explainers/kit/Explainer.tsx:213 (ExplainerBody) |     7 |     1 | medium   |
| D60 | Boomerang mode steps reverse playback on its own clock instead of driving the mix's rate             | site/src/explainers/kit/Explainer.tsx:198 (ExplainerBody) |     8 |     1 | medium   |
| D61 | Debugger polling stops while a playing explainer is paused by window blur, so the panel goes stale   | site/src/explainers/kit/Explainer.tsx:217 (ExplainerBody) |     8 |     1 | medium   |
| D62 | Number-line tick generation can draw several labels at exactly the same position                     | site/src/explainers/kit/draw.ts:87 (numberLine)           |     8 |     1 | low      |
