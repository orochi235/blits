# site.src.explainers.kit.ink: saturation

Repeated blind reviews of the area `site.src.explainers.kit.ink` (5 files, 772 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: D11 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr scour report site.src.explainers.kit.ink` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   3 |        4 |   4 |   0 |          – |      – |        – | $0.30 |    $0.07 |     2.0 |
|   2 | codex  |        4 |   2 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.41 |    $0.12 |     2.4 |
|   3 | codex  |        6 |   3 |       11 |   9 |   1 |       23.0 |   12.0 |    57.9% | $0.41 |    $0.10 |     3.3 |
|   4 | codex  |        5 |   3 |       14 |  11 |   1 |       34.6 |   20.6 |    54.6% | $0.52 |    $0.12 |     2.5 |
|   5 | codex  |        2 |   1 |       15 |  12 |   1 |       41.4 |   26.4 |    54.9% | $0.44 |    $0.14 |     2.0 |
|   6 | codex  |        6 |   1 |       16 |  11 |   2 |       41.2 |   25.2 |    38.0% | $0.45 |    $0.16 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        14 |       18 |       32.0 |   14.0 |    31.6% |       – |
| all sources | Chao2     |        14 |       18 |        6.0 |   14.0 |    31.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                               | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A secondary mouse press scrubs and pauses the explainer                                                | site/src/explainers/kit/Timeline.tsx:90 (Timeline)  |     – |     0 | medium   |
| D2  | The timeline playhead and slider value can go past the end after a debugger seek                       | site/src/explainers/kit/Timeline.tsx:55 (Timeline)  |     – |     0 | medium   |
| D3  | Zero-weight voices draw a filled strip as though they contribute                                       | site/src/explainers/kit/Timeline.tsx:47 (Timeline)  |     – |     0 | low      |
| D4  | Timeline drags map pointer coordinates against a different box from the one used to draw the tracks.   | site/src/explainers/kit/Timeline.tsx:59 (msAt)      |     – |     0 | low      |
| D5  | Timeline gradients can omit the final color of a run                                                   | site/src/explainers/kit/Timeline.tsx:132 (Timeline) |     – |     0 | low      |
| D6  | The timeline drag mixes events from different pointers                                                 | site/src/explainers/kit/Timeline.tsx:84 (Timeline)  |     3 |     1 | medium   |
| D7  | Announced slider time can exceed the slider maximum at End                                             | site/src/explainers/kit/Timeline.tsx:70 (Timeline)  |     – |     0 | low      |
| D8  | Timeline tracks drop explicit CSS voice colors.                                                        | site/src/explainers/kit/Timeline.tsx:111 (Timeline) |     – |     0 | low      |
| D9  | The timeline slider fails to support both pairs of arrow keys.                                         | site/src/explainers/kit/Timeline.tsx:73 (Timeline)  |     – |     0 | low      |
| D10 | A timeline drag can stop short of the pointer's release position                                       | site/src/explainers/kit/Timeline.tsx:102 (Timeline) |     – |     0 | low      |
| D11 | A touch scrub can lose the drag when pointer capture moves from a track to the slider                  | site/src/explainers/kit/Timeline.tsx:132 (Timeline) |     1 |     5 | medium   |
| D12 | Number-line tick generation can draw several labels at exactly the same position                       | site/src/explainers/kit/draw.ts:87 (numberLine)     |     3 |     1 | low      |
| D13 | Canvas color lookup can return inherited properties instead of CSS colors                              | site/src/explainers/kit/ink.ts:41 (readInk)         |     – |     0 | low      |
| D14 | Ledger columns can show inherited object members for values a voice never wrote                        | site/src/explainers/kit/Ledger.tsx:69 (Ledger)      |     – |     0 | low      |
| D15 | The ledger displays live weights alongside poses faded toward rest.                                    | site/src/explainers/kit/Ledger.tsx:66 (Ledger)      |     – |     0 | medium   |
| D16 | Ledger formatting can call inherited Object methods as formatters                                      | site/src/explainers/kit/Ledger.tsx:18 (Ledger)      |     – |     0 | low      |
| D17 | Ledger toggle rows discard additional voices with the same name                                        | site/src/explainers/kit/Ledger.tsx:93 (rows)        |     – |     0 | low      |
| D18 | The ledger ignores literal CSS voice colors                                                            | site/src/explainers/kit/Ledger.tsx:54 (Ledger)      |     – |     0 | low      |
| D19 | A nonlinear number line draws the rest marker and the bar origin in the wrong place                    | site/src/explainers/kit/draw.ts:50 (numberLine)     |     – |     0 | low      |
| D20 | A shallow number-line panel overlaps its rows with the axis labels                                     | site/src/explainers/kit/draw.ts:31 (numberLine)     |     – |     0 | medium   |
| D21 | A large number-line domain can freeze the canvas and page                                              | site/src/explainers/kit/draw.ts:40 (numberLine)     |     – |     0 | low      |
| D22 | Dashed traces lose their dash cadence on sloped series                                                 | site/src/explainers/kit/draw.ts:173 (trace)         |     – |     0 | low      |
| D23 | ticksFor can return more ticks than its stated maximum                                                 | site/src/explainers/kit/draw.ts:33 (ticksFor)       |     – |     0 | low      |
| D24 | After a debugger seek, the ledger combines cached poses with weights from a different frame            | site/src/explainers/kit/Ledger.tsx:71 (Ledger)      |     – |     0 | low      |
| D25 | Large negative overshoots clip the State explainer's numeric readout.                                  | site/src/explainers/kit/draw.ts:127 (numberLine)    |     – |     0 | medium   |
| D26 | Number-line ticks are drawn at different positions than the values they represent.                     | site/src/explainers/kit/draw.ts:85 (numberLine)     |     – |     0 | low      |
| D27 | Number-line tick generation produces more ticks than the requested maximum                             | site/src/explainers/kit/draw.ts:34 (ticksFor)       |     – |     0 | low      |
| D28 | The Home tint track displays hue changes before and after they occur                                   | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     1 |     1 | low      |
| D29 | Dashed traces show false gaps at sharp turns within a dash                                             | site/src/explainers/kit/draw.ts:224 (trace)         |     1 |     1 | low      |
| D30 | A small diagonal finger movement can discard a timeline tap                                            | site/src/explainers/kit/Timeline.tsx:124 (Timeline) |     1 |     4 | low      |
| D31 | Screen readers cannot read the Score timeline's track names                                            | site/src/explainers/kit/Timeline.tsx:69 (Timeline)  |     2 |     2 | low      |
| D32 | A late-starting voice can plot its constant color instead of its changing color                        | site/src/explainers/kit/courses.ts:86 (coursesOver) |     2 |     1 | low      |
| D33 | Timeline sampling publishes temporary mixes to the debug registry.                                     | site/src/explainers/kit/courses.ts:34 (coursesOver) |     3 |     1 | medium   |
| D34 | A shortened final sample biases which channel value fills a gap.                                       | site/src/explainers/kit/courses.ts:152 (held)       |     3 |     1 | low      |
| D35 | The timeline depicts a switched-off Home voice at full weight.                                         | site/src/explainers/kit/courses.ts:103 (tracksOf)   |     3 |     3 | medium   |
| D36 | A short color change that was sampled can still vanish from the timeline's color band                  | site/src/explainers/kit/Timeline.tsx:161 (Timeline) |     4 |     1 | low      |
| D37 | Lamp halos are drawn smaller on high-density displays                                                  | site/src/explainers/kit/draw.ts:276 (lamp)          |     4 |     1 | low      |
| D38 | Played color bands paint translucent colors twice, so they show darker or more opaque than they should | site/src/explainers/kit/Timeline.tsx:172 (Timeline) |     4 |     1 | low      |
| D39 | The number-line axis collapses or reverses when the viewport is narrow                                 | site/src/explainers/kit/draw.ts:66 (numberLine)     |     5 |     2 | low      |
| D40 | The timeline slider's key handler intercepts Ctrl+Home and Ctrl+End, which belong to the document      | site/src/explainers/kit/Timeline.tsx:79 (Timeline)  |     6 |     1 | low      |
