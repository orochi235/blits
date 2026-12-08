# core.motion.patch: saturation

Repeated blind reviews of the area `core.motion.patch` (2 files, 993 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.5%). The next defect should cost about $0.14. `skulkr scour report core.motion.patch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.5 |
|   2 | codex  |        9 |   2 |       13 |   6 |   7 |       14.3 |    1.3 |     9.0% | $0.22 |    $0.04 |     1.9 |
|   3 | codex  |       11 |   2 |       15 |   6 |   2 |       21.0 |    6.0 |    14.5% | $0.23 |    $0.05 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       21.0 |    6.0 |    14.5% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    6.0 |    14.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                     | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Motion patches retain every distinct channel name for the lifetime of the module                   | src/values/motion/motion.ts:65 (MotionPatch constructor)  |     1 |     3 | medium   |
| D2  | Sparse keyframes invent a stop for channels named after Object.prototype properties                | src/values/motion/patch.ts:138 (build)                    |     1 |     3 | low      |
| D3  | Spring starts moving when its default start and target come from a sampled callback                | src/values/motion/motion.ts:197 (SpringShape constructor) |     1 |     3 | medium   |
| D4  | A reflecting glide can calculate its rest and its trajectory against different bounds              | src/values/motion/motion.ts:234 (GlideShape.aim)          |     1 |     3 | low      |
| D5  | An infinite tween duration is accepted and the subject never advances                              | src/values/motion/motion.ts:320 (TweenShape.ms)           |     1 |     3 | low      |
| D6  | Mutating a standalone keyframe sample changes later samples of the patch                           | src/values/motion/patch.ts:548 (keys.at)                  |     1 |     1 | medium   |
| D7  | A retarget can reverse direction when its channel lerp is nonlinear                                | src/values/motion/patch.ts:366 (read)                     |     1 |     3 | medium   |
| D8  | Standalone key reads drop an own channel named __proto__                                           | src/values/motion/patch.ts:493 (readKeys)                 |     1 |     3 | low      |
| D9  | Numeric keyframe channel names reach option callbacks as strings                                   | src/values/motion/patch.ts:537 (keys)                     |     1 |     1 | low      |
| D10 | A nested motion read can replace the result of the outer read                                      | src/values/motion/motion.ts:111 (MotionPatch.read)        |     1 |     1 | low      |
| D11 | A key patch's kit silently overrides the receiving mix's interpolator                              | src/values/motion/patch.ts:149 (build)                    |     1 |     2 | medium   |
| D12 | Reading an array-valued keyframe endpoint exposes a mutable value that can change future playback. | src/values/motion/patch.ts:345 (read)                     |     2 |     2 | medium   |
| D13 | A copied keys patch can pick up stop edits the original ignores.                                   | src/values/motion/patch.ts:544 (keys)                     |     2 |     1 | low      |
| D14 | Same-phase keyframes select different winners at the beginning and end.                            | src/values/motion/patch.ts:220 (locate)                   |     3 |     1 | medium   |
| D15 | The glide factory documents spring-back for edge modes that stop or reflect.                       | src/values/motion/motion.ts:363 (glide)                   |     3 |     1 | low      |
