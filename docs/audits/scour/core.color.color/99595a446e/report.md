# core.color.color: saturation

Repeated blind reviews of the area `core.color.color` (3 files, 687 lines) at the frozen commit
`99595a446e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.9%). The next defect should cost about $0.17. `skulkr scour report core.color.color` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.7 |
|   2 | codex  |        7 |   3 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.22 |    $0.04 |     1.8 |
|   3 | codex  |        6 |   1 |       13 |   6 |   5 |       15.4 |    2.4 |    14.9% | $0.18 |    $0.05 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       13 |       15.4 |    2.4 |    14.9% |       – |
| all sources | Chao2     |         3 |       13 |        3.0 |    2.4 |    14.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                           | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | An ink tween can take its colors from a different motion sampled by its easing            | src/values/color/lch.ts:134 (closedLch)         |     1 |     2 | medium   |
| D2  | A hue-space glide can lose the chroma velocity it was released with                       | src/values/color/lch.ts:104 (closedLch)         |     1 |     1 | medium   |
| D3  | A spring retarget near neutral can discard its incoming chroma velocity                   | src/values/color/lch.ts:119 (closedLch)         |     1 |     2 | medium   |
| D4  | The color renderer can mistake negative coverage for a blend mode                         | src/values/color/color.ts:314 (toHex, css)      |     1 |     2 | medium   |
| D5  | The pin light description gives the wrong threshold for light layers                      | src/values/color/stack-rules.ts:113 (pinLight)  |     1 |     2 | low      |
| D6  | The color dodge description promises white over a black base                              | src/values/color/stack-rules.ts:41 (colorDodge) |     1 |     3 | low      |
| D7  | The color burn description promises black over a white base                               | src/values/color/stack-rules.ts:50 (colorBurn)  |     1 |     3 | low      |
| D8  | A spring released at zero coverage replaces the authored premultiplied color velocity     | src/values/color/lch.ts:113 (closedLch)         |     1 |     1 | medium   |
| D9  | The css documentation promises an alpha that blend-mode poses do not emit                 | src/values/color/color.ts:331 (css)             |     1 |     1 | low      |
| D10 | Four-component hue interpolation changes an authored gray endpoint                        | src/values/color/color.ts:88 (lerpLch)          |     2 |     1 | low      |
| D11 | An ink channel from another loaded copy loses hue motion                                  | src/values/color/color.ts:137 (roundsHue)       |     2 |     1 | medium   |
| D12 | A neutral voice can give canceled ink a vivid hue                                         | src/values/color/color.ts:103 (inked)           |     2 |     2 | medium   |
| D13 | A spring launched from gray drops the velocity component perpendicular to the target hue. | src/values/color/lch.ts:113 (closedLch)         |     3 |     1 | medium   |
