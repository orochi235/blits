# core.motion.patch: saturation

Repeated blind reviews of the area `core.motion.patch` (4 files, 993 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D26 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report core.motion.patch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.5 |
|   2 | codex  |        9 |   2 |       13 |   6 |   7 |       14.3 |    1.3 |     9.0% | $0.22 |    $0.04 |     1.9 |
|   3 | codex  |       11 |   2 |       15 |   6 |   2 |       21.0 |    6.0 |    14.5% | $0.23 |    $0.05 |     2.0 |
|   4 | codex  |        8 |   4 |       19 |  10 |   2 |       37.8 |   18.8 |    23.8% | $0.43 |    $0.06 |     2.1 |
|   5 | codex  |        6 |   3 |       21 |  11 |   3 |       37.1 |   16.1 |    23.6% | $0.35 |    $0.07 |     1.5 |
|   6 | codex  |        4 |   2 |       23 |  13 |   3 |       46.5 |   23.5 |    27.7% | $0.49 |    $0.09 |     2.9 |
|   7 | codex  |        4 |   1 |       24 |  13 |   4 |       42.1 |   18.1 |    26.2% | $0.52 |    $0.10 |     2.7 |
|   8 | codex  |       11 |  11 |       35 |  24 |   4 |       98.0 |   63.0 |    40.9% | $0.36 |    $0.08 |     2.3 |
|   9 | codex  |       12 |   6 |       41 |  24 |  10 |       66.6 |   25.6 |    32.0% | $0.34 |    $0.08 |     2.5 |
|  10 | codex  |        7 |   0 |       41 |  21 |   9 |       63.0 |   22.1 |    25.6% | $0.33 |    $0.09 |     2.3 |
|  11 | codex  |        7 |   2 |       43 |  22 |   9 |       67.4 |   24.4 |    24.8% | $0.27 |    $0.09 |     1.8 |
|  12 | codex  |        8 |   3 |       46 |  25 |   7 |       86.9 |   40.9 |    26.4% | $0.34 |    $0.09 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       22 |       41.2 |   19.2 |    23.7% |       – |
| all sources | Chao2     |        12 |       46 |       12.0 |   40.9 |    26.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                                                                       | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Motion patches retain every distinct channel name for the lifetime of the module                               | src/values/motion/motion.ts:65 (MotionPatch constructor)                                                    |     1 |     5 | medium   |
| D2  | Sparse keyframes invent a stop for channels named after Object.prototype properties                            | src/values/motion/patch.ts:138 (build)                                                                      |     1 |     3 | low      |
| D3  | Spring starts moving when its default start and target come from a sampled callback                            | src/values/motion/motion.ts:197 (SpringShape constructor)                                                   |     1 |     4 | medium   |
| D4  | A reflecting glide can calculate its rest and its trajectory against different bounds                          | src/values/motion/motion.ts:234 (GlideShape.aim)                                                            |     1 |     3 | low      |
| D5  | An infinite tween duration is accepted and the subject never advances                                          | src/values/motion/motion.ts:320 (TweenShape.ms)                                                             |     1 |     3 | low      |
| D6  | Mutating a standalone keyframe sample changes later samples of the patch                                       | src/values/motion/patch.ts:548 (keys.at)                                                                    |     1 |     1 | medium   |
| D7  | A retarget can reverse direction when its channel lerp is nonlinear                                            | src/values/motion/patch.ts:366 (read)                                                                       |     1 |     3 | medium   |
| D8  | Standalone key reads drop an own channel named __proto__                                                       | src/values/motion/patch.ts:493 (readKeys)                                                                   |     1 |     3 | low      |
| D9  | Numeric keyframe channel names reach option callbacks as strings                                               | src/values/motion/patch.ts:537 (keys)                                                                       |     1 |     1 | low      |
| D10 | A nested motion read can replace the result of the outer read                                                  | src/values/motion/motion.ts:111 (MotionPatch.read)                                                          |     1 |     1 | low      |
| D11 | A key patch's kit silently overrides the receiving mix's interpolator                                          | src/values/motion/patch.ts:149 (build)                                                                      |     1 |     2 | medium   |
| D12 | Reading an array-valued keyframe endpoint exposes a mutable value that can change future playback.             | src/values/motion/patch.ts:345 (read)                                                                       |     2 |     2 | medium   |
| D13 | A copied keys patch can pick up stop edits the original ignores.                                               | src/values/motion/patch.ts:544 (keys)                                                                       |     2 |     1 | medium   |
| D14 | Same-phase keyframes select different winners at the beginning and end.                                        | src/values/motion/patch.ts:220 (locate)                                                                     |     3 |     1 | medium   |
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
| D26 | A face track gives the wrong heading when the path uses a custom interpolator                                  | src/values/motion/key-face.ts:73 (faceTrack)                                                                |     8 |     5 | medium   |
| D27 | An interior stop can select an incoming heading the subject never traveled                                     | src/values/motion/key-face.ts:133 (directionAt)                                                             |     8 |     1 | low      |
| D28 | Prototype methods are mistaken for handles on otherwise straight tracks                                        | src/values/motion/patch.ts:227 (build)                                                                      |     8 |     1 | low      |
| D29 | A retarget turns off whole-path pacing for the entire position track                                           | src/values/motion/patch.ts:329 (read)                                                                       |     8 |     4 | medium   |
| D30 | Copying a faced patch to follow a different channel can crash at sample time                                   | src/values/motion/patch.ts:456 (builtOf)                                                                    |     8 |     4 | medium   |
| D31 | A face can use a heading from an instantaneous keyframe jump                                                   | src/values/motion/key-face.ts:159 (around)                                                                  |     8 |     1 | low      |
| D32 | Whole-path pacing can skip both endpoint key values                                                            | src/values/motion/patch.ts:329 (read)                                                                       |     8 |     5 | medium   |
| D33 | A face can write a number into a nonnumeric pose field                                                         | src/values/motion/key-face.ts:27 (KeyFace)                                                                  |     8 |     3 | medium   |
| D34 | A typed edit to a published keyframe matrix makes patch copies play differently from the original              | src/values/motion/patch.ts:526 (keys)                                                                       |     8 |     2 | medium   |
| D35 | Keyframe deltas drop non-enumerable own channels before building tracks                                        | src/values/motion/patch.ts:519 (keys)                                                                       |     8 |     1 | low      |
| D36 | An explicit delay for a face channel is silently discarded                                                     | src/values/motion/key-face.ts:86 (faceTrack)                                                                |     8 |     3 | medium   |
| D37 | A retarget can depart along an axis that was stationary                                                        | src/values/motion/key-bend.ts:80 (bendKey)                                                                  |     9 |     2 | medium   |
| D38 | A retarget drops the incoming handle on its first positive stop                                                | src/values/motion/patch.ts:351 (read)                                                                       |     9 |     2 | medium   |
| D39 | A copied patch silently drops a face option added to it                                                        | src/values/motion/patch.ts:205 (build)                                                                      |     9 |     1 | medium   |
| D40 | Standalone samples expose plain-object stop values, so mutating a sample can change the patch                  | src/values/motion/patch.ts:482 (keyCopy)                                                                    |     9 |     3 | medium   |
| D41 | A remapped retarget can jump away from the current value on its first frame                                    | src/values/motion/key-segment.ts:101 (segment)                                                              |     9 |     1 | medium   |
| D42 | Prototype-defined channel option methods disappear from the original keys patch                                | src/values/motion/patch.ts:532 (keys)                                                                       |     9 |     1 | low      |
| D43 | Retarget bending can return a non-unit quaternion                                                              | src/values/motion/key-bend.ts:75 (bendKey)                                                                  |    11 |     1 | medium   |
| D44 | Incompatible vector stops silently discard authored handles                                                    | src/values/motion/patch.ts:251 (build)                                                                      |    11 |     1 | low      |
| D45 | Path-paced facing turns before the corresponding position segment on a current start                           | src/values/motion/key-face.ts:117 (directionAt)                                                             |    12 |     1 | medium   |
| D46 | Facing switches to the outgoing direction at an interior standstill                                            | src/values/motion/key-face.ts:141 (spanWay)                                                                 |    12 |     1 | low      |
| D47 | Keyframe interpolation callbacks can return values of the wrong channel type                                   | src/values/motion/patch.ts:133 (KeysOptions)                                                                |    12 |     1 | medium   |
