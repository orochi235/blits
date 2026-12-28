# core.motion.easing.penner: saturation

Repeated blind reviews of the area `core.motion.easing.penner` (1 file, 902 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.52). The next defect should cost about $0.24. `skulkr ledger report core.motion.easing.penner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.10 |    $0.05 |     0.8 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.13 |    $0.12 |     1.0 |
|   3 | codex  |        2 |   0 |        2 |   0 |   0 |        2.0 |    0.0 |     0.0% | $0.11 |    $0.18 |     1.2 |
|   4 | codex  |        1 |   2 |        4 |   2 |   0 |        4.8 |    0.8 |    15.0% | $0.31 |    $0.17 |     1.9 |
|   5 | codex  |        0 |   0 |        4 |   2 |   0 |        4.8 |    0.8 |    16.7% | $0.14 |    $0.20 |     1.0 |
|   6 | codex  |        1 |   0 |        4 |   0 |   2 |        4.0 |    0.0 |     0.0% | $0.31 |    $0.28 |     1.9 |
|   7 | codex  |        1 |   1 |        5 |   1 |   2 |        5.2 |    0.2 |     5.5% | $0.32 |    $0.29 |     1.5 |
|   8 | codex  |        1 |   0 |        5 |   0 |   3 |        5.0 |    0.0 |     0.0% | $0.35 |    $0.36 |     1.2 |
|   9 | codex  |        1 |   1 |        6 |   1 |   3 |        6.1 |    0.1 |     4.4% | $0.31 |    $0.35 |     1.4 |
|  10 | codex  |        2 |   2 |        8 |   3 |   3 |        9.3 |    1.4 |    16.4% | $0.20 |    $0.29 |     1.1 |
|  11 | codex  |        1 |   0 |        8 |   2 |   4 |        8.5 |    0.5 |     8.9% | $0.22 |    $0.31 |     1.2 |
|  12 | codex  |        1 |   0 |        8 |   1 |   4 |        8.1 |    0.1 |     3.2% | $0.24 |    $0.34 |     1.1 |
|  13 | codex  |        0 |   0 |        8 |   1 |   4 |        8.1 |    0.1 |     3.3% | $0.13 |    $0.36 |     1.2 |
|  14 | codex  |        1 |   1 |        9 |   2 |   4 |        9.5 |    0.5 |     8.0% | $0.25 |    $0.35 |     2.0 |
|  15 | codex  |        0 |   0 |        9 |   2 |   4 |        9.5 |    0.5 |     8.2% | $0.13 |    $0.36 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        1 |        1.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        15 |        9 |       15.0 |    0.5 |     8.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                                                                                                                                                        | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The ease-in-out cubic fit briefly moves a value away from its destination                                      | src/values/motion/easing/penner.ts:50 (penner.easeInOutCubic)                                                                                                                                |     1 |     3 | low      |
| D2  | Changing exported Penner data can corrupt a named easing for unrelated callers                                 | src/values/motion/easing/penner.ts:10 (penner)                                                                                                                                               |     1 |     3 | low      |
| D3  | The easeInExpo fit, used to retarget, sends a subject far past its starting position                           | src/values/motion/easing/penner.ts:329 (penner.easeInExpo)                                                                                                                                   |     4 |     2 | medium   |
| D4  | The easeOutCirc fit, used to retarget, sends a subject far past its starting position                          | src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)                                                                                                                                  |     4 |     2 | medium   |
| D5  | Penner's starting slopes break velocity matching for fitted curves                                             | src/values/motion/easing/penner.ts:1118 (pennerStarts)                                                                                                                                       |     7 |     2 | medium   |
| D6  | The easeInBounce fit can reverse a subject's incoming velocity when it is retargeted                           | src/values/motion/easing/penner.ts:789 (penner.easeInBounce)                                                                                                                                 |     9 |     1 | medium   |
| D7  | The easeInExpo fit sends a retarget hundreds of times farther in the opposite direction                        | src/values/motion/easing/penner.ts:329 (penner.easeInExpo)                                                                                                                                   |    10 |     2 | medium   |
| D8  | The easeOutCirc fit sends a retarget far outside its requested range                                           | src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)                                                                                                                                  |    10 |     3 | medium   |
| D9  | The fitted bounce curves (easeOutBounce, easeInBounce, easeInOutBounce) miss their intermediate contact points | src/values/motion/easing/penner.ts:875 (penner.easeOutBounce), src/values/motion/easing/penner.ts:786 (penner.easeInBounce), src/values/motion/easing/penner.ts:964 (penner.easeInOutBounce) |    14 |     1 | low      |
