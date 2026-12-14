# core.motion.patch: saturation

Repeated blind reviews of the area `core.motion.patch` (2 files, 993 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.26. `skulkr scour report core.motion.patch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.5 |
|   2 | codex  |        9 |   2 |       13 |   6 |   7 |       14.3 |    1.3 |     9.0% | $0.22 |    $0.04 |     1.9 |
|   3 | codex  |       11 |   2 |       15 |   6 |   2 |       21.0 |    6.0 |    14.5% | $0.23 |    $0.05 |     2.0 |
|   4 | codex  |        8 |   4 |       19 |   8 |   4 |       25.0 |    6.0 |    15.4% | $0.43 |    $0.06 |     2.1 |
|   5 | codex  |        6 |   3 |       22 |  10 |   4 |       32.0 |   10.0 |    18.5% | $0.35 |    $0.07 |     1.5 |
|   6 | codex  |        4 |   2 |       24 |  11 |   5 |       34.1 |   10.1 |    19.0% | $0.49 |    $0.08 |     2.9 |
|   7 | codex  |        4 |   1 |       25 |  10 |   7 |       31.1 |    6.1 |    15.3% | $0.52 |    $0.10 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         7 |       25 |        7.0 |    6.1 |    15.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                                                                       | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Motion patches retain every distinct channel name for the lifetime of the module                               | src/values/motion/motion.ts:65 (MotionPatch constructor)                                                    |     1 |     5 | medium   |
| D2  | Sparse keyframes invent a stop for channels named after Object.prototype properties                            | src/values/motion/patch.ts:138 (build)                                                                      |     1 |     3 | low      |
| D3  | Spring starts moving when its default start and target come from a sampled callback                            | src/values/motion/motion.ts:197 (SpringShape constructor)                                                   |     1 |     4 | medium   |
| D4  | A reflecting glide can calculate its rest and its trajectory against different bounds                          | src/values/motion/motion.ts:234 (GlideShape.aim)                                                            |     1 |     3 | low      |
| D5  | An infinite tween duration is accepted and the subject never advances                                          | src/values/motion/motion.ts:320 (TweenShape.ms)                                                             |     1 |     3 | low      |
| D6  | Mutating a standalone keyframe sample changes later samples of the patch                                       | src/values/motion/patch.ts:548 (keys.at)                                                                    |     1 |     5 | medium   |
| D7  | A retarget can reverse direction when its channel lerp is nonlinear                                            | src/values/motion/patch.ts:366 (read)                                                                       |     1 |     3 | medium   |
| D8  | Standalone key reads drop an own channel named __proto__                                                       | src/values/motion/patch.ts:493 (readKeys)                                                                   |     1 |     3 | low      |
| D9  | Numeric keyframe channel names reach option callbacks as strings                                               | src/values/motion/patch.ts:537 (keys)                                                                       |     1 |     1 | low      |
| D10 | A nested motion read can replace the result of the outer read                                                  | src/values/motion/motion.ts:111 (MotionPatch.read)                                                          |     1 |     1 | low      |
| D11 | A key patch's kit silently overrides the receiving mix's interpolator                                          | src/values/motion/patch.ts:149 (build)                                                                      |     1 |     2 | medium   |
| D12 | Reading an array-valued keyframe endpoint exposes a mutable value that can change future playback.             | src/values/motion/patch.ts:345 (read)                                                                       |     2 |     2 | medium   |
| D13 | A copied keys patch can pick up stop edits the original ignores.                                               | src/values/motion/patch.ts:544 (keys)                                                                       |     2 |     2 | medium   |
| D14 | Same-phase keyframes select different winners at the beginning and end.                                        | src/values/motion/patch.ts:220 (locate)                                                                     |     3 |     2 | medium   |
| D15 | The glide factory documents spring-back for edge modes that stop or reflect.                                   | src/values/motion/motion.ts:363 (glide)                                                                     |     3 |     1 | low      |
| D16 | An interior keyframe's segment interpolation can fail to land on the keyframe's declared value                 | src/values/motion/patch.ts:288 (segment), src/values/motion/patch.ts:319 (readNumber)                       |     4 |     1 | medium   |
| D17 | A reflecting glide can come to rest on a wall while substantial speed remains                                  | src/values/motion/motion.ts:245 (GlideShape.aim)                                                            |     4 |     1 | low      |
| D18 | A tween's reported easing spec can change without its actual motion changing                                   | src/values/motion/motion.ts:315 (TweenShape constructor), src/values/motion/motion.ts:321 (TweenShape.spec) |     4 |     1 | low      |
| D19 | The glide factory's edge options can be silently ignored                                                       | src/values/motion/motion.ts:390 (glide)                                                                     |     4 |     2 | low      |
| D20 | Keyframes silently discard symbol-keyed channels                                                               | src/values/motion/patch.ts:496 (keys)                                                                       |     5 |     2 | low      |
| D21 | Nested keyframe values the caller authored are not copied, so editing them afterward changes an existing patch | src/values/motion/patch.ts:498 (keys)                                                                       |     5 |     1 | medium   |
| D22 | The keyframe sampler throws when it is detached and passed as a callback                                       | src/values/motion/patch.ts:513 (keys)                                                                       |     5 |     1 | low      |
| D23 | A finite channel delay on an infinite keyframe patch makes its samples NaN                                     | src/values/motion/patch.ts:223 (shift)                                                                      |     6 |     2 | low      |
| D24 | A keyframe patch exposes mutable easing data that can be edited to disagree with its actual playback           | src/values/motion/patch.ts:565 (given)                                                                      |     6 |     1 | low      |
| D25 | A nested probe during a keyframe read overwrites a vector already written into the outer keyframe sample       | src/values/motion/patch.ts:425 (readKeys)                                                                   |     7 |     1 | medium   |
