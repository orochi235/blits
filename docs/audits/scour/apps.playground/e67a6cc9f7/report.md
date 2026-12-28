# apps.playground: saturation

Repeated blind reviews of the area `apps.playground` (3 files, 43 lines) at the frozen commit
`e67a6cc9f7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.71). The next defect should cost about $0.19. `skulkr ledger report apps.playground` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.06 |    $0.02 |     0.6 |
|   2 | codex  |        2 |   0 |        3 |   1 |   2 |        3.1 |    0.1 |     4.0% | $0.11 |    $0.06 |     0.7 |
|   3 | codex  |        2 |   0 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.09 |    $0.08 |     0.6 |
|   4 | codex  |        2 |   0 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.12 |    $0.12 |     0.8 |
|   5 | codex  |        2 |   1 |        4 |   2 |   0 |        4.8 |    0.8 |    12.1% | $0.08 |    $0.11 |     0.7 |
|   6 | codex  |        1 |   1 |        5 |   3 |   0 |        7.5 |    2.5 |    20.8% | $0.27 |    $0.14 |     1.4 |
|   7 | codex  |        0 |   0 |        5 |   3 |   0 |        7.6 |    2.6 |    21.4% | $0.12 |    $0.17 |     1.9 |
|   8 | codex  |        0 |   0 |        5 |   3 |   0 |        7.6 |    2.6 |    21.9% | $0.17 |    $0.20 |     1.2 |
|   9 | codex  |        1 |   1 |        6 |   4 |   0 |       11.3 |    5.3 |    28.4% | $0.16 |    $0.19 |     0.8 |
|  10 | codex  |        1 |   0 |        6 |   3 |   1 |        7.3 |    1.4 |    20.0% | $0.12 |    $0.21 |     0.8 |
|  11 | codex  |        1 |   0 |        6 |   3 |   0 |        8.7 |    2.7 |    18.2% | $0.13 |    $0.24 |     0.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        1 |        1.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        11 |        6 |       11.0 |    2.7 |    18.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                  | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A failed Oswald download raises an unhandled promise rejection                               | apps/playground/src/Playground.tsx:17 (Playground)     |     1 |     5 | medium   |
| D2  | A slow diagram font download blocks the entire playground                                    | apps/playground/src/Playground.tsx:26 (Playground)     |     1 |     1 | low      |
| D3  | The standalone playground opens the debug panel for `?panel=off`                             | apps/playground/src/main.tsx:5 (module initialization) |     1 |     4 | low      |
| D4  | A failed panel import leaves the requested debug panel absent without feedback               | apps/playground/src/main.tsx:6 (entry point)           |     5 |     1 | low      |
| D5  | A debug-panel module that fails to load can stop the standalone editor from rendering at all | apps/playground/src/Playground.tsx:3 (Playground)      |     6 |     1 | medium   |
| D6  | A failed debug panel load prevents the standalone playground from opening                    | apps/playground/src/main.tsx:8 (standalone bootstrap)  |     9 |     3 | medium   |
