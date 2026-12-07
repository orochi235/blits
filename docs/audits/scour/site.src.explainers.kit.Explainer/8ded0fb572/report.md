# site.src.explainers.kit.Explainer: saturation

Repeated blind reviews of the area `site.src.explainers.kit.Explainer` (6 files, 883 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.2%). The next defect should cost about $0.12. `skulkr scour report site.src.explainers.kit.Explainer` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       16 |  16 |       16 |  16 |   0 |          – |      – |        – | $0.20 |    $0.01 |     2.0 |
|   2 | codex  |       18 |   6 |       22 |  10 |  12 |       24.1 |    2.1 |     8.7% | $0.20 |    $0.02 |     2.0 |
|   3 | codex  |       18 |   3 |       25 |   8 |   7 |       28.0 |    3.0 |     8.2% | $0.18 |    $0.02 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       25 |       28.0 |    3.0 |     8.2% |       – |
| all sources | Chao2     |         3 |       25 |        3.0 |    3.0 |     8.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                     | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | The explainer advances playback on a private animation clock                        | site/src/explainers/kit/Explainer.tsx:214 (ExplainerBody) |     1 |     3 | high     |
| D2  | The main scene and twin run on separate clocks                                      | site/src/explainers/kit/Explainer.tsx:115 (ExplainerBody) |     1 |     3 | medium   |
| D3  | Creating registered players during render leaks abandoned players                   | site/src/explainers/kit/Explainer.tsx:109 (ExplainerBody) |     1 |     3 | medium   |
| D4  | The timeline drag mixes events from different pointers                              | site/src/explainers/kit/Timeline.tsx:84 (Timeline)        |     1 |     3 | medium   |
| D5  | Shortening the score leaves its paused playhead beyond the new end                  | site/src/explainers/kit/Explainer.tsx:210 (ExplainerBody) |     1 |     3 | medium   |
| D6  | A short forward scrub can book and play score audio                                 | site/src/explainers/kit/Explainer.tsx:324 (ExplainerBody) |     1 |     3 | medium   |
| D7  | A paused canvas keeps the previous color scheme                                     | site/src/explainers/kit/Explainer.tsx:256 (ExplainerBody) |     1 |     3 | medium   |
| D8  | Track visibility and repeat changes leave other mounted explainers out of date      | site/src/explainers/kit/Explainer.tsx:147 (ExplainerBody) |     1 |     2 | low      |
| D9  | Announced slider time can exceed the slider maximum at End                          | site/src/explainers/kit/Timeline.tsx:70 (Timeline)        |     1 |     2 | low      |
| D10 | A nonlinear number line draws the rest marker and the bar origin in the wrong place | site/src/explainers/kit/draw.ts:50 (numberLine)           |     1 |     1 | low      |
| D11 | A shallow number-line panel overlaps its rows with the axis labels                  | site/src/explainers/kit/draw.ts:31 (numberLine)           |     1 |     1 | medium   |
| D12 | Reduced motion is sampled only at mount                                             | site/src/explainers/kit/hooks.ts:5 (useReducedMotion)     |     1 |     3 | medium   |
| D13 | The global Space shortcut toggles playback after another control handles the key    | site/src/explainers/kit/space.ts:22 (onKey)               |     1 |     1 | low      |
| D14 | The Space shortcut steals spaces from plaintext editing hosts                       | site/src/explainers/kit/space.ts:24 (onKey)               |     1 |     3 | low      |
| D15 | Focus loss fades the canvas poses while the scene and ledger stay at full weight    | site/src/explainers/kit/Explainer.tsx:192 (ExplainerBody) |     1 |     2 | medium   |
| D16 | Pausing Score leaves already booked notes playing                                   | site/src/explainers/kit/Explainer.tsx:283 (ExplainerBody) |     1 |     3 | medium   |
| D17 | A replacement scene draws the previous scene's frame                                | site/src/explainers/kit/Explainer.tsx:257 (ExplainerBody) |     2 |     2 | medium   |
| D18 | Once mode can stop before the mix reaches its announced end                         | site/src/explainers/kit/Explainer.tsx:220 (ExplainerBody) |     2 |     2 | medium   |
| D19 | Course sampling creates unnamed mixes                                               | site/src/explainers/kit/Explainer.tsx:122 (ExplainerBody) |     2 |     1 | low      |
| D20 | Holding Space after toggling a demo can scroll the page                             | site/src/explainers/kit/space.ts:22 (onKey)               |     2 |     2 | low      |
| D21 | A large number-line domain can freeze the canvas and page                           | site/src/explainers/kit/draw.ts:40 (numberLine)           |     2 |     2 | low      |
| D22 | Dashed traces lose their dash cadence on sloped series                              | site/src/explainers/kit/draw.ts:173 (trace)               |     2 |     1 | low      |
| D23 | Twin settling uses the main scene's channel definitions.                            | site/src/explainers/kit/Explainer.tsx:274 (ExplainerBody) |     3 |     1 | low      |
| D24 | Timeline tracks drop explicit CSS voice colors.                                     | site/src/explainers/kit/Timeline.tsx:111 (Timeline)       |     3 |     1 | low      |
| D25 | The timeline slider fails to support both pairs of arrow keys.                      | site/src/explainers/kit/Timeline.tsx:73 (Timeline)        |     3 |     1 | low      |
