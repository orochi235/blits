# core.motion.laws.solve: saturation

Repeated blind reviews of the area `core.motion.laws.solve` (3 files, 440 lines) at the frozen commit
`e6856ffd29`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.29. `skulkr ledger report core.motion.laws.solve` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.19 |    $0.09 |     1.8 |
|   2 | codex  |        3 |   3 |        5 |   5 |   0 |       10.0 |    5.0 |    66.7% | $0.32 |    $0.10 |     3.2 |
|   3 | codex  |        4 |   1 |        6 |   3 |   3 |        7.0 |    1.0 |    16.7% | $0.23 |    $0.12 |     2.3 |
|   4 | codex  |        2 |   1 |        7 |   4 |   2 |       10.0 |    3.0 |    27.3% | $0.36 |    $0.16 |     3.4 |
|   5 | codex  |        2 |   0 |        7 |   4 |   1 |        9.4 |    2.4 |    27.4% | $0.24 |    $0.19 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        14 |        7 |        9.8 |    2.8 |    29.6% |       – |
| all sources | Chao2     |        14 |        7 |        5.0 |    2.8 |    29.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                                                 | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | Standalone drifts keep slow axes that cued drifts stop at release                                    | src/values/motion/laws/solve.ts:56 (solveSpring)                      |     – |     0 | medium   |
| D2  | A solved spring can start moving after reporting that it landed                                      | src/values/motion/laws/solve.ts:65 (solveSpring)                      |     – |     0 | medium   |
| D3  | A strongly overdamped spring can get a zero decay rate                                               | src/values/motion/laws/laws.ts:47 (springLaw)                         |     – |     0 | low      |
| D4  | Computing the damping ratio can turn a critically damped spring into an undamped one                 | src/values/motion/laws/laws.ts:40 (springLaw)                         |     – |     0 | low      |
| D5  | A rounded sample can put the reported coast landing bound after the actual landing.                  | src/values/motion/laws/solve.ts:73 (landsIn)                          |     – |     0 | low      |
| D6  | A landed sample can silently omit axes                                                               | src/values/motion/laws/solve.ts:117 (solveSpring, returned at method) |     1 |     2 | low      |
| D7  | The work limit can make a weakly damped spring miss its first settling window                        | src/values/motion/laws/solve.ts:186 (landing)                         |     1 |     3 | medium   |
| D8  | An underdamped spring's turn iterator can return the current turn again                              | src/values/motion/laws/turns.ts:53 (turnsOf)                          |     2 |     4 | medium   |
| D9  | A speed-settled coast can report motion after all its axes have stopped                              | src/values/motion/laws/solve.ts:119 (solveSpring)                     |     2 |     1 | low      |
| D10 | The documented equivalence to a cued spring breaks after a brief settling window                     | src/values/motion/laws/solve.ts:36 (SpringRun)                        |     2 |     1 | medium   |
| D11 | Speed-settled solve options accept a spring that pulls toward its target                             | src/values/motion/laws/solve.ts:25 (SolveSpringOptions)               |     3 |     1 | low      |
| D12 | A coast sampled at its exact landing time can still return the moving pose instead of the landed one | src/values/motion/laws/solve.ts:193 (landing)                         |     4 |     1 | low      |
| D13 | Undamped axis settling can exhaust memory when the spring has repeated axes                          | src/values/motion/laws/landing-bound.ts:103 (stillPhase)              |     – |     0 | high     |
| D14 | The undamped axis solver rejects a reachable settling phase at the threshold                         | src/values/motion/laws/landing-bound.ts:89 (stillPhase)               |     – |     0 | low      |
| D15 | Length settling can reject an undamped spring that reaches both thresholds                           | src/values/motion/laws/landing-bound.ts:159 (stillLengthPhase)        |     – |     0 | low      |
