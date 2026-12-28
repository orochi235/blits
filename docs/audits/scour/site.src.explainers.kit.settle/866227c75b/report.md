# site.src.explainers.kit.settle: saturation

Repeated blind reviews of the area `site.src.explainers.kit.settle` (3 files, 253 lines) at the frozen commit
`866227c75b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D13 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report site.src.explainers.kit.settle` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   2 |        3 |   3 |   0 |          – |      – |        – | $0.34 |    $0.11 |     3.1 |
|   2 | codex  |        3 |   0 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.21 |    $0.11 |     2.0 |
|   3 | codex  |        6 |   3 |        9 |   7 |   1 |       16.0 |    7.0 |    51.0% | $0.21 |    $0.08 |     2.2 |
|   4 | codex  |        4 |   1 |       10 |   6 |   3 |       14.5 |    4.5 |    28.1% | $0.29 |    $0.10 |     2.5 |
|   5 | codex  |        3 |   0 |       10 |   5 |   3 |       13.3 |    3.3 |    20.2% | $0.29 |    $0.13 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       11 |       16.6 |    5.6 |    16.4% |       – |
| all sources | Chao2     |        10 |       11 |        5.0 |    5.6 |    16.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                   | where                                                     | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Space can toggle a demo outside the visible viewport after pinch zoom                                    | site/src/explainers/kit/space.ts:14 (shown)               |     – |     0 | low      |
| D2  | Releasing a duplicate Space registration disables the surviving registration                             | site/src/explainers/kit/space.ts:50 (onSpace)             |     2 |     2 | low      |
| D3  | Space on a debug panel button toggles a demo instead of pressing the button                              | site/src/explainers/kit/space.ts:25 (onKey)               |     2 |     3 | medium   |
| D4  | The settled Channel ledger can display a product that differs from the product of its displayed factors. | site/src/explainers/kit/settle.ts:148 (settled)           |     – |     0 | medium   |
| D5  | The focus fade scales rendered poses outside the explainer mixes                                         | site/src/explainers/kit/settle.ts:89 (settled)            |     – |     0 | medium   |
| D6  | The settle mix stops updating the display once its animation goes idle                                   | site/src/explainers/kit/settle.ts:75 (useSettle)          |     – |     0 | low      |
| D7  | Settling detaches a channel's scale method from its receiver                                             | site/src/explainers/kit/settle.ts:90 (settled)            |     – |     0 | low      |
| D8  | Settling leaves the solo lamps lit                                                                       | site/src/explainers/kit/settle.ts:86 (settled)            |     – |     0 | medium   |
| D9  | Signal's lamps never settle on window blur                                                               | site/src/explainers/kit/settle.ts:93 (settled)            |     – |     0 | medium   |
| D10 | Settling ignores the weight threshold of a last channel                                                  | site/src/explainers/kit/settle.ts:90 (settled)            |     – |     0 | medium   |
| D11 | Blurring the Role explainer breaks the role's handover for the focused subject                           | site/src/explainers/kit/settle.ts:170 (settled)           |     1 |     1 | medium   |
| D12 | Focus settling bypasses the scene mixes' gains                                                           | site/src/explainers/kit/settle.ts:140 (settled)           |     3 |     2 | medium   |
| D13 | Equal played values make settling mistake a role for independent multipliers                             | site/src/explainers/kit/settle.ts:187 (settled)           |     1 |     5 | medium   |
| D14 | Space pauses a demo while focus is in the scrollable search results                                      | site/src/explainers/kit/space.ts:26 (onKey)               |     1 |     1 | low      |
| D15 | The explainer settle mix runs on a separate transport                                                    | site/src/explainers/kit/settle.ts:26 (Settle.constructor) |     3 |     1 | medium   |
| D16 | Rest-less contributions survive below their effective off weight when settling                           | site/src/explainers/kit/settle.ts:168 (settled)           |     3 |     1 | low      |
| D17 | A held Space can stop scrolling when a demo enters view                                                  | site/src/explainers/kit/space.ts:37 (onKey)               |     3 |     1 | low      |
| D18 | The Role comparison lamp settles its product differently from the ledger lamp                            | site/src/explainers/kit/settle.ts:174 (settled)           |     4 |     2 | medium   |
