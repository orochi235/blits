# core.motion.laws.closed: saturation

Repeated blind reviews of the area `core.motion.laws.closed` (4 files, 825 lines) at the frozen commit
`40278196cc`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D34 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.22. `skulkr scour report core.motion.laws.closed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |   9 |       15 |  15 |   0 |          – |      – |        – | $0.27 |    $0.02 |     3.1 |
|   2 | codex  |       10 |   1 |       18 |  11 |   7 |       22.3 |    4.3 |    19.4% | $0.17 |    $0.02 |     2.1 |
|   3 | codex  |       11 |   5 |       23 |  15 |   3 |       48.0 |   25.0 |    34.7% | $0.22 |    $0.03 |     2.4 |
|   4 | codex  |        5 |   3 |       26 |  18 |   2 |       86.8 |   60.8 |    40.9% | $0.34 |    $0.04 |     1.8 |
|   5 | codex  |        4 |   1 |       27 |  17 |   4 |       55.9 |   28.9 |    33.1% | $0.35 |    $0.05 |     2.4 |
|   6 | codex  |        4 |   0 |       27 |  16 |   4 |       53.7 |   26.7 |    29.1% | $0.35 |    $0.06 |     1.9 |
|   7 | codex  |        3 |   2 |       29 |  18 |   4 |       63.7 |   34.7 |    32.2% | $0.44 |    $0.07 |     2.0 |
|   8 | codex  |        6 |   3 |       32 |  19 |   5 |       63.6 |   31.6 |    30.5% | $0.38 |    $0.08 |     2.4 |
|   9 | codex  |        5 |   0 |       32 |  16 |   6 |       51.0 |   19.0 |    23.2% | $0.37 |    $0.09 |     1.8 |
|  10 | codex  |        2 |   0 |       32 |  16 |   6 |       51.2 |   19.2 |    22.7% | $0.36 |    $0.10 |     1.6 |
|  11 | codex  |        3 |   0 |       32 |  16 |   5 |       55.3 |   23.3 |    22.1% | $0.44 |    $0.12 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        7 |        8.2 |    1.2 |    14.3% |       – |
| all sources | Chao2     |        11 |       32 |       11.0 |   23.3 |    22.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                         | where                                                | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|----------|
| D1  | Standalone drifts keep slow axes that cued drifts stop at release                                                              | src/values/motion/laws/solve.ts:56 (solveSpring)     |     – |     0 | medium   |
| D2  | A solved spring can start moving after reporting that it landed                                                                | src/values/motion/laws/solve.ts:65 (solveSpring)     |     – |     0 | medium   |
| D3  | A coast can lose its release velocity when its rest rounds to its start                                                        | src/values/motion/laws/closed.ts:158 (solveGlide)    |     – |     0 | low      |
| D4  | An ink member disables motion spaces for its entire vector                                                                     | src/values/motion/laws/spaces.ts:111 (spaceOf)       |     1 |     1 | medium   |
| D5  | A strongly overdamped spring can get a zero decay rate                                                                         | src/values/motion/laws/laws.ts:47 (springLaw)        |     1 |     1 | low      |
| D6  | Computing the damping ratio can turn a critically damped spring into an undamped one                                           | src/values/motion/laws/laws.ts:40 (springLaw)        |     2 |     1 | low      |
| D7  | An undamped circular orbit reports zero time to a landing it can never reach                                                   | src/values/motion/laws/closed.ts:457 (landsAfter)    |     1 |     2 | low      |
| D8  | A long length-settled speed coast can report an infinite wait before a finite stop                                             | src/values/motion/laws/closed.ts:377 (coastSlowing)  |     1 |     1 | low      |
| D9  | Length-based settling can snap axes whose actual distance exceeds the threshold.                                               | src/values/motion/laws/closed.ts:344 (closed)        |     1 |     1 | medium   |
| D10 | Speed-based coasting uses inconsistent vector norms for its rest point and its samples.                                        | src/values/motion/laws/closed.ts:378 (coastSlowing)  |     2 |     1 | low      |
| D11 | Speed-based coasting can throw when solving a wide set of axes.                                                                | src/values/motion/laws/closed.ts:39 (coastRest)      |     – |     0 | low      |
| D12 | A rounded sample can put the reported coast landing bound after the actual landing.                                            | src/values/motion/laws/solve.ts:73 (landsIn)         |     – |     0 | low      |
| D13 | A hard edge stop stays unlanded with exact sampling.                                                                           | src/values/motion/laws/closed.ts:329 (closed)        |     – |     0 | low      |
| D14 | A lossless reflecting glide stops at its 256th impact while it still has speed                                                 | src/values/motion/laws/closed.ts:248 (reflected)     |     1 |     5 | medium   |
| D15 | The landing search can miss a narrow settling window and report an infinite wait.                                              | src/values/motion/laws/solve.ts:136 (landing)        |     1 |     6 | medium   |
| D16 | A slowly settling spring can exhaust the landing search before it reaches a finite landing.                                    | src/values/motion/laws/solve.ts:138 (landing)        |     1 |     3 | medium   |
| D17 | Exact sampling at Infinity reports landed for a trajectory with no finite landing.                                             | src/values/motion/laws/solve.ts:86 (solveSpring)     |     1 |     1 | low      |
| D18 | The frequency calculation can overflow before taking a representable square root.                                              | src/values/motion/laws/laws.ts:39 (springLaw)        |     1 |     3 | low      |
| D19 | Heavy damping can make the fast root infinite even when it is representable.                                                   | src/values/motion/laws/laws.ts:50 (springLaw)        |     1 |     3 | low      |
| D20 | A bounded glide approaching an edge from outside can skip spring-back.                                                         | src/values/motion/laws/closed.ts:210 (solveBound)    |     1 |     1 | low      |
| D21 | Reconstructing a coast from its rest can erase its release position.                                                           | src/values/motion/laws/solve.ts:94 (solveSpring)     |     1 |     3 | low      |
| D22 | Squaring the energy can turn a finite spring landing bound into Infinity.                                                      | src/values/motion/laws/closed.ts:471 (landsAfter)    |     1 |     2 | low      |
| D23 | A zero-stiffness spring can lose its initial velocity when its time constant underflows.                                       | src/values/motion/laws/laws.ts:44 (springLaw)        |     1 |     1 | low      |
| D24 | Strong overdamping can erase or reverse the supplied release velocity.                                                         | src/values/motion/laws/closed.ts:171 (solveOver)     |     2 |     1 | low      |
| D25 | Exact speed-settled coasts stop when the exponential underflows.                                                               | src/values/motion/laws/closed.ts:413 (coastSlowing)  |     3 |     1 | low      |
| D26 | Small positive thresholds can make the landing bound overflow even when the landing time is finite.                            | src/values/motion/laws/closed.ts:458 (landsAfter)    |     3 |     1 | low      |
| D27 | An intermediate displacement can overflow even when the speed threshold makes the true coast rest finite.                      | src/values/motion/laws/closed.ts:57 (coastRest)      |     3 |     1 | low      |
| D28 | An overflowing initial norm can keep a length-settled coast moving past its rest threshold.                                    | src/values/motion/laws/closed.ts:406 (coastSlowing)  |     3 |     1 | low      |
| D29 | A stationary zero-stiffness spring can produce a NaN rest point.                                                               | src/values/motion/laws/laws.ts:44 (springLaw)        |     3 |     1 | low      |
| D30 | An undamped spring whose axes have incompatible phases makes the landing search run over 100,000 solves on its first query     | src/values/motion/laws/solve.ts:150 (landing)        |     4 |     2 | medium   |
| D31 | A cued coast can change position at the instant of release                                                                     | src/values/motion/laws/closed.ts:400 (closed)        |     4 |     3 | low      |
| D32 | An exact critically damped spring returns NaN when sampled at infinite time                                                    | src/values/motion/laws/closed.ts:164 (solveCritical) |     4 |     3 | low      |
| D33 | Exact damped springs other than critically damped ones return NaN when sampled at Infinity, from the shared setup in prepare   | src/values/motion/laws/closed.ts:112 (prepare)       |     5 |     2 | low      |
| D34 | A length-settled undamped spring skips its first landing window and reports a later landing                                    | src/values/motion/laws/solve.ts:103 (solveSpring)    |     7 |     5 | medium   |
| D35 | With exact sampling, a bounded glide stopped exactly by its bounds (coincident reflecting bounds) never reports that it landed | src/values/motion/laws/closed.ts:407 (closed)        |     7 |     5 | low      |
| D36 | A bounded glide with zero settle can report an asymptotic approach as a finite stop                                            | src/values/motion/laws/closed.ts:407 (closed)        |     8 |     1 | low      |
| D37 | Exact bounded springbacks return NaN when sampled at infinite time                                                             | src/values/motion/laws/closed.ts:257 (springBack)    |     8 |     3 | low      |
| D38 | A cached nested vector space can drop its contribution to length settling when the space is copied                             | src/values/motion/laws/spaces.ts:132 (spaceOf)       |     8 |     2 | low      |
