# apps.playground.blits.stages: saturation

Repeated blind reviews of the area `apps.playground.blits.stages` (3 files, 309 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D16 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.16. `skulkr ledger report apps.playground.blits.stages` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.15 |    $0.03 |     0.9 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.18 |    $0.05 |     1.2 |
|   3 | codex  |        5 |   1 |        8 |   3 |   2 |        9.5 |    1.5 |    11.3% | $0.16 |    $0.06 |     1.1 |
|   4 | codex  |        3 |   0 |        8 |   3 |   0 |       10.3 |    2.3 |    11.8% | $0.10 |    $0.07 |     0.8 |
|   5 | codex  |        6 |   1 |        9 |   3 |   1 |       10.2 |    1.2 |     9.9% | $0.14 |    $0.08 |     1.3 |
|   6 | codex  |        2 |   2 |       11 |   5 |   1 |       15.2 |    4.2 |    16.5% | $0.14 |    $0.08 |     0.8 |
|   7 | codex  |        2 |   0 |       11 |   3 |   3 |       12.3 |    1.3 |     7.5% | $0.16 |    $0.09 |     0.7 |
|   8 | codex  |        2 |   0 |       11 |   3 |   1 |       12.3 |    1.3 |     8.6% | $0.14 |    $0.11 |     0.7 |
|   9 | codex  |        4 |   2 |       13 |   5 |   1 |       17.4 |    4.4 |    13.2% | $0.15 |    $0.10 |     0.9 |
|  10 | codex  |        4 |   1 |       14 |   5 |   2 |       19.6 |    5.6 |    11.5% | $0.16 |    $0.11 |     1.0 |
|  11 | codex  |        3 |   3 |       17 |   8 |   2 |       31.5 |   14.5 |    17.7% | $0.18 |    $0.10 |     1.4 |
|  12 | codex  |        4 |   2 |       19 |   8 |   4 |       26.3 |    7.3 |    15.6% | $0.18 |    $0.10 |     1.4 |
|  13 | codex  |        3 |   0 |       19 |   7 |   3 |       26.5 |    7.5 |    13.1% | $0.20 |    $0.11 |     1.7 |
|  14 | codex  |        5 |   2 |       21 |   9 |   2 |       39.8 |   18.8 |    15.8% | $0.21 |    $0.11 |     1.6 |
|  15 | codex  |        3 |   1 |       22 |   9 |   3 |       34.6 |   12.6 |    14.8% | $0.19 |    $0.11 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       10.4 |    2.4 |    19.8% |       – |
| all sources | Chao2     |        15 |       22 |       15.0 |   12.6 |    14.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | A dot’s rotation tick erases previously painted subjects and selection outlines                | apps/playground/src/blits/stages/draw.ts:121 (dot)          |     1 |     5 | medium   |
| D2  | Narrow dot stages draw separate columns but report the same pointer coordinate for all of them | apps/playground/src/blits/stages/draw.ts:69 (dotsAt)        |     1 |     4 | low      |
| D3  | Authored black renders as the theme accent                                                     | apps/playground/src/blits/stages/draw.ts:92 (paint)         |     1 |     4 | medium   |
| D4  | CSS accent colors outside six-digit hex give partial color poses the wrong underlay            | apps/playground/src/blits/stages/draw.ts:91 (paint)         |     1 |     4 | low      |
| D5  | A device pixel ratio change can leave the stage at the old backing resolution                  | apps/playground/src/blits/stages/Stage.tsx:59 (Stage)       |     1 |     4 | low      |
| D6  | Sparse dot grids clip their resting circles at the stage edges.                                | apps/playground/src/blits/stages/draw.ts:49 (dotsLayout)    |     2 |     2 | medium   |
| D7  | Tapping a new location leaves pointer-driven voices at the previous location.                  | apps/playground/src/blits/stages/Stage.tsx:103 (Stage)      |     2 |     1 | medium   |
| D8  | Combining marks are drawn in separate cells from their letters                                 | apps/playground/src/blits/stages/draw.ts:164 (drawLetters)  |     3 |     1 | medium   |
| D9  | Small stages reverse the axes of the drawn dot grid.                                           | apps/playground/src/blits/stages/draw.ts:41 (dotsLayout)    |     5 |     1 | low      |
| D10 | Letter-stage pointer circles cannot follow the pointer vertically                              | apps/playground/src/blits/stages/draw.ts:73 (dotsAt)        |     6 |     5 | medium   |
| D11 | A one-row or one-column dot stage ignores placement on that axis                               | apps/playground/src/blits/stages/draw.ts:36 (axis)          |     6 |     5 | medium   |
| D12 | Growing a dot can make its visible edge unpickable                                             | apps/playground/src/blits/stages/draw.ts:219 (pickAt)       |     9 |     1 | medium   |
| D13 | Coincident places select the subject underneath the one drawn on top                           | apps/playground/src/blits/stages/draw.ts:219 (pickAt)       |     9 |     2 | low      |
| D14 | Right-to-left text is laid out in reverse reading order                                        | apps/playground/src/blits/stages/draw.ts:91 (lettersLayout) |    10 |     1 | medium   |
| D15 | Clicking a scaled letter can miss its visible glyph                                            | apps/playground/src/blits/stages/draw.ts:235 (pickAt)       |    11 |     2 | medium   |
| D16 | A dot's notch can intercept clicks on the dot visible beneath it                               | apps/playground/src/blits/stages/draw.ts:236 (pickAt)       |    11 |     5 | medium   |
| D17 | A tap can pick against a pointer-driven pose that has never been painted                       | apps/playground/src/blits/stages/Stage.tsx:123 (Stage)      |    11 |     4 | medium   |
| D18 | Resizing the stage leaves pointer weights centered at the old dot coordinate                   | apps/playground/src/blits/stages/Stage.tsx:63 (Stage)       |    12 |     1 | medium   |
| D19 | A space drawn over a visible letter takes its click                                            | apps/playground/src/blits/stages/draw.ts:236 (pickAt)       |    12 |     3 | medium   |
| D20 | Keyboard users cannot pick a stage subject for the inspector                                   | apps/playground/src/blits/stages/Stage.tsx:117 (Stage)      |    14 |     1 | medium   |
| D21 | Resting dots cover neighboring centers on a dense grid                                         | apps/playground/src/blits/stages/draw.ts:53 (frameOf)       |    14 |     1 | medium   |
| D22 | A touch scroll that starts on the stage changes the inspector selection                        | apps/playground/src/blits/stages/Stage.tsx:122 (Stage)      |    15 |     1 | low      |
