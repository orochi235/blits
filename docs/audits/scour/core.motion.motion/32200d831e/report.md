# core.motion.motion: saturation

Repeated blind reviews of the area `core.motion.motion` (1 file, 441 lines) at the frozen commit
`32200d831e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.5%). The next defect should cost about $0.31. `skulkr scour report core.motion.motion` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.19 |    $0.05 |     1.3 |
|   2 | codex  |        7 |   4 |        8 |   5 |   3 |       10.1 |    2.1 |    20.7% | $0.18 |    $0.05 |     1.5 |
|   3 | codex  |        4 |   0 |        8 |   3 |   3 |        9.0 |    1.0 |    10.0% | $0.17 |    $0.07 |     1.4 |
|   4 | codex  |        3 |   3 |       11 |   6 |   3 |       15.5 |    4.5 |    25.0% | $0.33 |    $0.08 |     2.1 |
|   5 | codex  |        3 |   2 |       13 |   7 |   4 |       17.9 |    4.9 |    25.9% | $0.36 |    $0.09 |     1.5 |
|   6 | codex  |        2 |   1 |       14 |   8 |   3 |       22.9 |    8.9 |    30.2% | $0.32 |    $0.11 |     1.6 |
|   7 | codex  |        3 |   1 |       15 |   8 |   4 |       21.9 |    6.9 |    26.4% | $0.32 |    $0.12 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        7 |       10.8 |    3.8 |    40.1% |       – |
| all sources | Chao2     |        10 |       16 |        7.0 |   14.4 |    18.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                                                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Motion patches retain every distinct channel name for the lifetime of the module              | src/values/motion/motion.ts:65 (MotionPatch constructor)                                                    |     1 |     3 | medium   |
| D2  | Spring starts moving when its default start and target come from a sampled callback           | src/values/motion/motion.ts:197 (SpringShape constructor)                                                   |     1 |     2 | medium   |
| D3  | A reflecting glide can calculate its rest and its trajectory against different bounds         | src/values/motion/motion.ts:234 (GlideShape.aim)                                                            |     6 |     1 | medium   |
| D4  | An infinite tween duration is accepted and the subject never advances                         | src/values/motion/motion.ts:320 (TweenShape.ms)                                                             |     1 |     3 | medium   |
| D5  | A nested motion read can replace the result of the outer read                                 | src/values/motion/motion.ts:111 (MotionPatch.read)                                                          |     2 |     2 | medium   |
| D6  | The glide factory documents spring-back for edge modes that stop or reflect.                  | src/values/motion/motion.ts:363 (glide)                                                                     |     – |     0 | low      |
| D7  | Reversed glide bounds can move a stationary subject even though no valid interval exists      | src/values/motion/motion.ts:285 (GlideShape.box)                                                            |     1 |     2 | low      |
| D8  | A motion can classify a subject using a different callback result from the one it sampled.    | src/values/motion/motion.ts:181 (StockShape.scalar)                                                         |     2 |     1 | medium   |
| D9  | Changing a reused easing options object makes tween metadata disagree with its curve.         | src/values/motion/motion.ts:321 (TweenShape constructor)                                                    |     2 |     1 | low      |
| D10 | An outside glide whose coast ends exactly at the edge skips spring-back.                      | src/values/motion/motion.ts:253 (GlideShape.aim)                                                            |     2 |     1 | low      |
| D11 | A reflecting glide can come to rest on a wall while substantial speed remains                 | src/values/motion/motion.ts:245 (GlideShape.aim)                                                            |     4 |     1 | low      |
| D12 | A tween's reported easing spec can change without its actual motion changing                  | src/values/motion/motion.ts:315 (TweenShape constructor), src/values/motion/motion.ts:321 (TweenShape.spec) |     – |     0 | low      |
| D13 | The glide factory's edge options can be silently ignored                                      | src/values/motion/motion.ts:390 (glide)                                                                     |     4 |     4 | low      |
| D14 | Spring and glide shapes expose spec metadata that can stop matching the law they actually run | src/values/motion/motion.ts:195 (SpringShape.spec), src/values/motion/motion.ts:224 (GlideShape.spec)       |     4 |     1 | low      |
| D15 | A zero-stiffness spring still evaluates its target even though the target is ignored          | src/values/motion/motion.ts:193 (SpringShape constructor)                                                   |     5 |     2 | medium   |
| D16 | The glide factory's docs give the wrong stopping distance for speed settling                  | src/values/motion/motion.ts:384 (glide)                                                                     |     5 |     1 | low      |
| D17 | An undamped drift spring advertises speed settling even though it never slows                 | src/values/motion/motion.ts:375 (spring)                                                                    |     7 |     1 | low      |
