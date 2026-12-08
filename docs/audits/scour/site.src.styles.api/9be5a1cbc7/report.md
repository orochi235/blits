# site.src.styles.api: saturation

Repeated blind reviews of the area `site.src.styles.api` (5 files, 994 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). The next defect should cost about $0.87. `skulkr scour report site.src.styles.api` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.17 |    $0.02 |     1.4 |
|   2 | codex  |        8 |   0 |        8 |   0 |   8 |        8.0 |    0.0 |     0.0% | $0.14 |    $0.04 |     1.5 |
|   3 | codex  |        8 |   1 |        9 |   1 |   1 |        9.0 |    0.0 |     2.1% | $0.17 |    $0.05 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |        9.0 |    0.0 |     2.1% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    0.0 |     2.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                       | where                                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1  | The reference sort buttons clip their keyboard focus indicators              | site/src/styles/api.css:181 (.api-order)                       |     1 |     3 | medium   |
| D2  | The inks example clips its left column on narrow phones                      | site/src/styles/examples.css:104 (.live .inks)                 |     1 |     3 | medium   |
| D3  | The status-lights demo cuts off its Fetch controls on narrow screens         | site/src/styles/guide-status-lights.css:10 (.live .status-row) |     1 |     3 | medium   |
| D4  | Unwrapped rig readouts lose their values on narrow screens                   | site/src/styles/rig.css:98 (.live .rig-read)                   |     1 |     3 | medium   |
| D5  | The focused skip link can sit behind the rail logo                           | site/src/styles/site.css:76 (.skip:focus)                      |     1 |     2 | medium   |
| D6  | Light-mode reference badges have low-contrast kind letters                   | site/src/styles/api.css:47 (.api-badge)                        |     1 |     3 | medium   |
| D7  | Light-mode signature highlighting makes type names and literals hard to read | site/src/styles/api.css:82 (.tk-type, .tk-ref, .tk-lit)        |     1 |     3 | medium   |
| D8  | Stack-order chips make their A and B identifiers hard to read                | site/src/styles/rig.css:81 (.live .rig-chip)                   |     1 |     3 | medium   |
| D9  | Wide documentation tables push the entire page wider than the viewport.      | site/src/styles/site.css:177 (.page table)                     |     3 |     1 | medium   |
