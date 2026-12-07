# site.src.explainers.kit.Ledger: saturation

Repeated blind reviews of the area `site.src.explainers.kit.Ledger` (6 files, 553 lines) at the frozen commit
`dca8ce79bf`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.06. `skulkr scour report site.src.explainers.kit.Ledger` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.14 |    $0.02 |     1.2 |
|   2 | codex  |       12 |   5 |       14 |   7 |   7 |       15.8 |    1.8 |    11.1% | $0.16 |    $0.02 |     1.9 |
|   3 | codex  |       12 |   4 |       18 |   9 |   3 |       27.0 |    9.0 |    20.5% | $0.23 |    $0.03 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       18 |       29.3 |   11.3 |    24.1% |       – |
| all sources | Chao2     |         6 |       18 |        3.0 |   11.3 |    24.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                               | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A secondary mouse press scrubs and pauses the explainer                                              | site/src/explainers/kit/Timeline.tsx:90 (Timeline)  |     1 |     3 | medium   |
| D2  | The timeline can merge distinct voices that share only a display name                                | site/src/explainers/kit/courses.ts:102 (tracksOf)   |     1 |     3 | medium   |
| D3  | Numeric tracks keep an old value across gaps even when a later sample is closer                      | site/src/explainers/kit/courses.ts:124 (held)       |     1 |     3 | low      |
| D4  | Canvas color lookup can return inherited properties instead of CSS colors                            | site/src/explainers/kit/ink.ts:41 (readInk)         |     1 |     2 | low      |
| D5  | Switching a voice from the keyboard drops focus from its checkbox                                    | site/src/explainers/kit/ledger-rows.ts:26 (rows)    |     1 |     3 | medium   |
| D6  | The timeline playhead and slider value can go past the end after a debugger seek                     | site/src/explainers/kit/Timeline.tsx:55 (Timeline)  |     1 |     3 | medium   |
| D7  | Zero-weight voices draw a filled strip as though they contribute                                     | site/src/explainers/kit/Timeline.tsx:47 (Timeline)  |     1 |     1 | low      |
| D8  | The track sampler omits the terminal frame of runs that end between frame ticks                      | site/src/explainers/kit/courses.ts:29 (coursesOver) |     1 |     3 | medium   |
| D9  | Ledger columns can show inherited object members for values a voice never wrote                      | site/src/explainers/kit/Ledger.tsx:69 (Ledger)      |     1 |     1 | low      |
| D10 | The explainer kit uses an independent demo clock.                                                    | site/src/explainers/kit/scene.ts:3 (FRAME)          |     2 |     2 | medium   |
| D11 | Voices with a constant color have no color band.                                                     | site/src/explainers/kit/courses.ts:74 (coursesOver) |     2 |     1 | low      |
| D12 | The ledger displays live weights alongside poses faded toward rest.                                  | site/src/explainers/kit/Ledger.tsx:66 (Ledger)      |     2 |     2 | medium   |
| D13 | Timeline drags map pointer coordinates against a different box from the one used to draw the tracks. | site/src/explainers/kit/Timeline.tsx:59 (msAt)      |     2 |     1 | low      |
| D14 | Track samples can be plotted at times the player never reached.                                      | site/src/explainers/kit/courses.ts:41 (coursesOver) |     2 |     1 | medium   |
| D15 | Timeline gradients can omit the final color of a run                                                 | site/src/explainers/kit/Timeline.tsx:132 (Timeline) |     3 |     1 | low      |
| D16 | Long runs can throw while choosing or drawing a numeric channel                                      | site/src/explainers/kit/courses.ts:65 (coursesOver) |     3 |     1 | low      |
| D17 | Turning every Home voice off still replays the entire run to draw a placeholder                      | site/src/explainers/kit/courses.ts:95 (tracksOf)    |     3 |     1 | low      |
| D18 | Track sampling briefly publishes mixes intended to stay private                                      | site/src/explainers/kit/courses.ts:31 (coursesOver) |     3 |     1 | low      |
| D19 | Ledger formatting can call inherited Object methods as formatters                                    | site/src/explainers/kit/Ledger.tsx:18 (Ledger)      |     – |     0 | low      |
| D20 | Ledger toggle rows discard additional voices with the same name                                      | site/src/explainers/kit/Ledger.tsx:93 (rows)        |     – |     0 | low      |
| D21 | The ledger ignores literal CSS voice colors                                                          | site/src/explainers/kit/Ledger.tsx:54 (Ledger)      |     – |     0 | low      |
