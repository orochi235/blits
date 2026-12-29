# core.color.color: saturation

Repeated blind reviews of the area `core.color.color` (3 files, 687 lines) at the frozen commit
`99595a446e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D36 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr ledger report core.color.color` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.7 |
|   2 | codex  |        7 |   3 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.22 |    $0.04 |     1.8 |
|   3 | codex  |        6 |   1 |       13 |   6 |   5 |       15.4 |    2.4 |    14.9% | $0.18 |    $0.05 |     1.5 |
|   4 | codex  |        5 |   4 |       17 |  10 |   5 |       24.5 |    7.5 |    28.8% | $0.38 |    $0.06 |     2.2 |
|   5 | codex  |        6 |   1 |       18 |   8 |   7 |       21.7 |    3.7 |    18.0% | $0.42 |    $0.08 |     2.2 |
|   6 | codex  |        4 |   3 |       21 |  11 |   6 |       29.4 |    8.4 |    25.8% | $0.39 |    $0.09 |     2.1 |
|   7 | codex  |        6 |   1 |       22 |  11 |   6 |       30.6 |    8.6 |    23.3% | $0.42 |    $0.10 |     2.0 |
|   8 | codex  |        3 |   3 |       25 |  14 |   6 |       39.3 |   14.3 |    29.0% | $0.33 |    $0.10 |     1.9 |
|   9 | codex  |        5 |   4 |       29 |  17 |   7 |       47.3 |   18.3 |    32.1% | $0.35 |    $0.10 |     2.4 |
|  10 | codex  |        7 |   2 |       31 |  15 |  10 |       41.1 |   10.1 |    23.8% | $0.35 |    $0.11 |     2.5 |
|  11 | codex  |        2 |   0 |       31 |  15 |   9 |       42.4 |   11.4 |    23.5% | $0.25 |    $0.11 |     1.2 |
|  12 | codex  |        4 |   1 |       32 |  16 |   8 |       46.7 |   14.7 |    24.0% | $0.31 |    $0.12 |     2.0 |
|  13 | codex  |        6 |   6 |       38 |  22 |   8 |       65.9 |   27.9 |    31.0% | $0.34 |    $0.11 |     2.3 |
|  14 | codex  |        5 |   1 |       39 |  19 |  12 |       53.0 |   14.0 |    24.1% | $0.27 |    $0.11 |     1.5 |
|  15 | codex  |        6 |   1 |       40 |  18 |  11 |       53.7 |   13.7 |    21.2% | $0.32 |    $0.12 |     1.9 |
|  16 | codex  |        6 |   2 |       42 |  20 |  10 |       60.8 |   18.8 |    22.3% | $0.41 |    $0.12 |     2.6 |
|  17 | codex  |        5 |   1 |       43 |  21 |   9 |       66.1 |   23.1 |    22.4% | $0.34 |    $0.13 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       11 |       15.0 |    4.0 |    16.2% |       – |
| all sources | Chao2     |        17 |       43 |       17.0 |   23.1 |    22.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                       | where                                                                       | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|------:|------:|----------|
| D1  | An ink tween can take its colors from a different motion sampled by its easing                               | src/values/color/lch.ts:134 (closedLch)                                     |     1 |     2 | medium   |
| D2  | A hue-space glide can lose the chroma velocity it was released with                                          | src/values/color/lch.ts:104 (closedLch)                                     |     1 |     1 | medium   |
| D3  | A spring retarget near neutral can discard its incoming chroma velocity                                      | src/values/color/lch.ts:119 (closedLch)                                     |     1 |     2 | medium   |
| D4  | The color renderer can mistake negative coverage for a blend mode                                            | src/values/color/color.ts:314 (toHex, css)                                  |     1 |     4 | medium   |
| D5  | The pin light description gives the wrong threshold for light layers                                         | src/values/color/stack-rules.ts:113 (pinLight)                              |     1 |     2 | low      |
| D6  | The color dodge description promises white over a black base                                                 | src/values/color/stack-rules.ts:41 (colorDodge)                             |     1 |     3 | low      |
| D7  | The color burn description promises black over a white base                                                  | src/values/color/stack-rules.ts:50 (colorBurn)                              |     1 |     3 | low      |
| D8  | A spring released at zero coverage replaces the authored premultiplied color velocity                        | src/values/color/lch.ts:113 (closedLch)                                     |     1 |     1 | medium   |
| D9  | The css documentation promises an alpha that blend-mode poses do not emit                                    | src/values/color/color.ts:331 (css)                                         |     1 |     1 | low      |
| D10 | Four-component hue interpolation changes an authored gray endpoint                                           | src/values/color/color.ts:88 (lerpLch)                                      |     2 |     1 | low      |
| D11 | An ink channel from another loaded copy loses hue motion                                                     | src/values/color/color.ts:137 (roundsHue)                                   |     2 |     1 | medium   |
| D12 | A neutral voice can give canceled ink a vivid hue                                                            | src/values/color/color.ts:103 (inked)                                       |     2 |     2 | medium   |
| D13 | A spring launched from gray drops the velocity component perpendicular to the target hue.                    | src/values/color/lch.ts:113 (closedLch)                                     |     3 |     1 | medium   |
| D14 | The oklab helper's documentation says it returns three components, but it returns four                       | src/values/color/color.ts:272 (oklab)                                       |     4 |     2 | low      |
| D15 | Color factories silently accept vector sum rules and throw away their axes                                   | src/values/color/color.ts:153 (averages)                                    |     4 |     3 | low      |
| D16 | A hue-space drift can report that it is at rest before it starts moving                                      | src/values/color/lch.ts:174 (closedLch)                                     |     4 |     1 | medium   |
| D17 | An ink spring retarget during coverage overshoot loses its position and velocity                             | src/values/color/lch.ts:109 (startRates)                                    |     4 |     4 | medium   |
| D18 | A hue motion on an ink member of a vector is not recognized as hue-rounding, so it interpolates through gray | src/values/color/color.ts:144 (roundsHue)                                   |     5 |     1 | medium   |
| D19 | An ordered blend rule loses its layer limit when the color comes from another loaded copy of blits           | src/values/color/color.ts:216 (color), src/values/color/color.ts:247 (ink)  |     6 |     1 | medium   |
| D20 | The color API documentation promises true opacity for lighten and darken, which they do not deliver          | src/values/color/color.ts:174 (color)                                       |     6 |     1 | low      |
| D21 | An ink spring heading to a transparent target can darken the color a kick introduces                         | src/values/color/lch.ts:101 (startRates)                                    |     6 |     2 | medium   |
| D22 | Folding into a four-number ink contribution corrupts both its chroma and its coverage                        | src/values/color/color.ts:260 (ink fold)                                    |     7 |     1 | low      |
| D23 | Norm overflows or underflows for finite inputs with large powers                                             | src/values/color/extremes.ts:78 (norm)                                      |     – |     0 | medium   |
| D24 | A large top bound can round away fully weighted min values.                                                  | src/values/color/extremes.ts:38 (min)                                       |     – |     0 | low      |
| D25 | A quiet norm voice is lost when two louder voices cancel in the merge                                        | src/values/color/extremes.ts:79 (norm.merge)                                |     – |     0 | medium   |
| D26 | A packed ink motion desaturates a blended pose as soon as it starts                                          | src/values/color/lch.ts:70 (lchPair)                                        |     8 |     5 | medium   |
| D27 | Retargeting an ink tween during an undershoot changes its current color contribution                         | src/values/color/lch.ts:60 (lchPair)                                        |     8 |     1 | medium   |
| D28 | Retargeting a nearly neutral ink tween changes its hue at zero progress                                      | src/values/color/lch.ts:262 (solveLch)                                      |     8 |     2 | low      |
| D29 | An ink overshoot stores negative chroma in a folded contribution                                             | src/values/color/color.ts:157 (lerpInk)                                     |     9 |     4 | medium   |
| D30 | A color key at extrapolated zero coverage still changes other voices' color                                  | src/values/color/color.ts:96 (lerpLabInto)                                  |     9 |     3 | medium   |
| D31 | An ink tween undershoot cancels the coverage of other voices                                                 | src/values/color/lch.ts:264 (solveLch)                                      |     9 |     2 | medium   |
| D32 | A folded ink color changes representation when replaced on lanes                                             | src/values/color/color.ts:248 (color)                                       |     9 |     1 | medium   |
| D33 | A negative-coverage ink motion adds chroma while subtracting the rest of the color                           | src/values/color/color.ts:128 (inked)                                       |    10 |     1 | medium   |
| D34 | Signed coverage in a replacing color can masquerade as a blend-mode tag                                      | src/values/color/color.ts:358 (toHex)                                       |    10 |     1 | medium   |
| D35 | The layHex documentation overstates when divide reverses multiply                                            | src/values/color/color.ts:394 (layHex)                                      |    12 |     1 | low      |
| D36 | Direct replacement merges accept folded ink poses                                                            | src/values/color/color.ts:234 (replacing)                                   |    13 |     5 | low      |
| D37 | Ink interpolation changes a folded hue vector as soon as it leaves an endpoint                               | src/values/color/color.ts:153 (lerpInk)                                     |    13 |     2 | medium   |
| D38 | Hue tweens report zero velocity at the end when read backward                                                | src/values/color/lch.ts:303 (solveLch)                                      |    13 |     5 | medium   |
| D39 | Signed averaging coverage can render as a blend-mode tag                                                     | src/values/color/color.ts:380 (toHex)                                       |    13 |     3 | medium   |
| D40 | Packed ordered color members are skipped by motion coverage checks                                           | src/values/color/coverage.ts:38 (coverageOf)                                |    13 |     5 | medium   |
| D41 | Replacement interpolation erases an accepted folded layer at its own endpoint                                | src/values/color/color.ts:218 (lerpInkReplacement and lerpColorReplacement) |    13 |     1 | low      |
| D42 | A tween from a folded blend layer can disappear before reaching its next color                               | src/values/color/coverage.ts:61 (cover)                                     |    14 |     3 | medium   |
| D43 | A speed-settled ink glide jumps at release and coasts too far                                                | src/values/color/lch.ts:275 (solveLch)                                      |    15 |     1 | medium   |
| D44 | Retargeting a hidden blend motion can turn its negative coverage into a visible layer                        | src/values/color/coverage.ts:62 (cover)                                     |    16 |     1 | medium   |
| D45 | A hue motion treats an opaque folded layer's tag as negative coverage                                        | src/values/color/lch.ts:110 (motionPair)                                    |    16 |     1 | medium   |
| D46 | The css helper documentation describes partially covered additive layers as opaque                           | src/values/color/color.ts:432 (css)                                         |    17 |     1 | low      |
