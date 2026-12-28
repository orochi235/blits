# apps.playground.widgets.ExprInput: saturation

Repeated blind reviews of the area `apps.playground.widgets.ExprInput` (4 files, 130 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.71). The next defect should cost about $0.21. `skulkr ledger report apps.playground.widgets.ExprInput` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.06 |    $0.06 |     0.5 |
|   2 | codex  |        3 |   2 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.08 |    $0.05 |     1.0 |
|   3 | codex  |        2 |   0 |        3 |   1 |   1 |        3.0 |    0.0 |     8.3% | $0.08 |    $0.07 |     0.9 |
|   4 | codex  |        4 |   3 |        6 |   4 |   1 |        8.3 |    2.3 |    34.3% | $0.11 |    $0.06 |     0.9 |
|   5 | codex  |        2 |   0 |        6 |   3 |   2 |        7.8 |    1.8 |    18.8% | $0.10 |    $0.07 |     1.0 |
|   6 | codex  |        2 |   2 |        8 |   5 |   2 |       13.2 |    5.2 |    30.8% | $0.12 |    $0.07 |     0.6 |
|   7 | codex  |        2 |   0 |        8 |   3 |   4 |        9.0 |    1.0 |    13.0% | $0.13 |    $0.09 |     0.7 |
|   8 | codex  |        2 |   0 |        8 |   3 |   2 |       10.0 |    2.0 |    14.0% | $0.13 |    $0.10 |     0.7 |
|   9 | codex  |        2 |   2 |       10 |   5 |   2 |       15.6 |    5.6 |    22.7% | $0.13 |    $0.09 |     1.2 |
|  10 | codex  |        2 |   0 |       10 |   3 |   4 |       11.0 |    1.0 |    10.5% | $0.14 |    $0.11 |     1.1 |
|  11 | codex  |        3 |   1 |       11 |   4 |   2 |       14.6 |    3.6 |    14.5% | $0.18 |    $0.12 |     1.3 |
|  12 | codex  |        2 |   0 |       11 |   4 |   2 |       14.7 |    3.7 |    13.6% | $0.13 |    $0.13 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        12 |       11 |       12.0 |    3.7 |    13.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                                                    | first | codex | severity |
|-----|------------------------------------------------------------------------------------|--------------------------------------------------------------------------|------:|------:|----------|
| D1  | Keyboard and idle handling can commit an unfinished IME draft                      | apps/playground/src/widgets/ExprInput/ExprInput.tsx:31 (ExprInput)       |     1 |     5 | medium   |
| D2  | Escape restores the accepted text but leaves the rejected draft's error visible.   | apps/playground/src/widgets/ExprInput/ExprInput.tsx:32 (ExprInput)       |     2 |     1 | medium   |
| D3  | Mobile keyboard assistance can alter case-sensitive expression text.               | apps/playground/src/widgets/ExprInput/ExprInput.tsx:44 (ExprInput)       |     2 |     2 | low      |
| D4  | Retyping a rejected expression after Escape cannot commit it again.                | apps/playground/src/widgets/ExprInput/ExprInput.tsx:32 (ExprInput)       |     4 |     1 | low      |
| D5  | The Broken story still marks a corrected expression invalid.                       | apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx:19 (Harness) |     4 |     2 | low      |
| D6  | The single-line editor removes significant newlines from expressions.              | apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)       |     4 |     1 | medium   |
| D7  | Blurring during IME composition can leave the expression uncommitted               | apps/playground/src/widgets/ExprInput/ExprInput.tsx:76 (ExprInput)       |     6 |     3 | medium   |
| D8  | Turning off idle settling leaves an already scheduled commit active                | apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)       |     6 |     3 | medium   |
| D9  | Blurring during IME composition can submit both the provisional and the final text | apps/playground/src/widgets/ExprInput/ExprInput.tsx:81 (ExprInput)       |     9 |     4 | medium   |
| D10 | Safari can treat the IME confirmation key as a field submission                    | apps/playground/src/widgets/ExprInput/ExprInput.tsx:49 (ExprInput.key)   |     9 |     4 | medium   |
| D11 | The stagger stories show a compile error when the stagger expression is cleared    | apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx:11 (Harness) |    11 |     1 | low      |
