# core.motion.easing.easing: saturation

Repeated blind reviews of the area `core.motion.easing.easing` (5 files, 828 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (11.4%). The next defect should cost about $0.14. `skulkr scour report core.motion.easing.easing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.19 |    $0.01 |     1.9 |
|   2 | codex  |       13 |   3 |       16 |   6 |  10 |       16.9 |    0.9 |     5.3% | $0.24 |    $0.03 |     2.3 |
|   3 | codex  |       13 |   3 |       19 |   7 |   4 |       23.1 |    4.1 |    11.4% | $0.24 |    $0.04 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       19 |       23.1 |    4.1 |    11.4% |       – |
| all sources | Chao2     |         3 |       19 |        3.0 |    4.1 |    11.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                          | where                                                 | first | codex | severity |
|-----|---------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Inherited object properties pass easing-name validation                         | src/values/motion/easing/easing.ts:228 (curve)        |     1 |     3 | low      |
| D2  | A small CSS linear start jump is interpreted as a finite slope                  | src/values/motion/easing/easing.ts:117 (startSlope)   |     1 |     1 | low      |
| D3  | Inverting an owner remap misses the start of a final plateau                    | src/values/motion/easing/remap.ts:93 (ownTime)        |     1 |     3 | medium   |
| D4  | An owner remap can pass validation while reversing its children's clock         | src/values/motion/easing/remap.ts:43 (forward)        |     1 |     3 | medium   |
| D5  | Bézier inversion can accept a point far from the requested output               | src/values/motion/easing/easing.ts:58 (bezier)        |     1 |     2 | medium   |
| D6  | A tween can report that it landed while its easing still has motion ahead       | src/values/motion/easing/tweened.ts:65 (eased)        |     1 |     3 | medium   |
| D7  | Retrying a failed easing evaluation returns a stale sample                      | src/values/motion/easing/tweened.ts:27 (left)         |     1 |     3 | low      |
| D8  | A frozen-before function patch cannot be read at negative voice time            | src/values/motion/easing/velocity.ts:79 (fnRead)      |     1 |     2 | medium   |
| D9  | A function patch's velocity method loses its receiver                           | src/values/motion/easing/velocity.ts:112 (fnRead)     |     1 |     2 | low      |
| D10 | A remapped function patch can report zero velocity while its elapsed time moves | src/values/motion/easing/velocity.ts:91 (fnRead)      |     1 |     3 | medium   |
| D11 | Copying a wave with a different depth channel leaves its declared writes stale  | src/values/motion/easing/wave.ts:102 (wave)           |     1 |     3 | medium   |
| D12 | A stepped remap lends a velocity spike just before its jump                     | src/values/motion/easing/velocity.ts:126 (remapSlope) |     1 |     1 | low      |
| D13 | An undefined optional wave depth produces NaN                                   | src/values/motion/easing/wave.ts:73 (planOf)          |     1 |     3 | medium   |
| D14 | A CSS linear easing extrapolates a doubled first stop from the wrong side       | src/values/motion/easing/easing.ts:207 (linearCurve)  |     2 |     2 | medium   |
| D15 | A steep continuous linear easing is treated as a jump during retargeting        | src/values/motion/easing/easing.ts:123 (startSlope)   |     2 |     1 | low      |
| D16 | A function patch reports motion on the first frame of an end freeze             | src/values/motion/easing/velocity.ts:89 (fnRead)      |     2 |     1 | medium   |
| D17 | Latest-frame reads miss function patches running backward without a first pass  | src/values/motion/easing/velocity.ts:78 (fnRead)      |     3 |     1 | medium   |
| D18 | A function-patch read loses shared keep state during initialization             | src/values/motion/easing/velocity.ts:103 (fnRead)     |     3 |     1 | medium   |
| D19 | Tween velocity spikes before a step that has yet to happen                      | src/values/motion/easing/tweened.ts:57 (eased)        |     3 |     1 | medium   |
