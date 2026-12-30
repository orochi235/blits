# core.motion.patch: saturation

Repeated blind reviews of the area `core.motion.patch` (2 files, 993 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D73 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.31. `skulkr ledger report core.motion.patch` rewrites this file from the ledger.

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
|   9 | codex  |       12 |   6 |       40 |  23 |  10 |       63.5 |   23.5 |    31.0% | $0.34 |    $0.08 |     2.5 |
|  10 | codex  |        7 |   0 |       40 |  21 |   8 |       64.8 |   24.8 |    26.5% | $0.33 |    $0.09 |     2.3 |
|  11 | codex  |        7 |   2 |       42 |  22 |   8 |       69.5 |   27.5 |    25.6% | $0.27 |    $0.09 |     1.8 |
|  12 | codex  |        8 |   3 |       45 |  25 |   6 |       92.7 |   47.7 |    27.2% | $0.34 |    $0.09 |     2.3 |
|  13 | codex  |        5 |   5 |       49 |  29 |   6 |      113.7 |   64.7 |    30.5% | $0.30 |    $0.09 |     2.8 |
|  14 | codex  |        7 |   6 |       55 |  34 |   7 |      131.7 |   76.7 |    33.3% | $0.40 |    $0.09 |     3.4 |
|  15 | codex  |        6 |   4 |       59 |  36 |   9 |      126.2 |   67.2 |    33.1% | $0.36 |    $0.09 |     2.7 |
|  16 | codex  |        8 |   5 |       64 |  40 |   9 |      147.3 |   83.3 |    34.7% | $0.42 |    $0.09 |     3.8 |
|  17 | codex  |        7 |   1 |       65 |  37 |  13 |      114.6 |   49.6 |    30.0% | $0.32 |    $0.09 |     2.6 |
|  18 | codex  |        7 |   3 |       68 |  40 |  10 |      143.6 |   75.6 |    31.1% | $0.41 |    $0.09 |     3.1 |
|  19 | codex  |        6 |   5 |       73 |  45 |  10 |      168.9 |   95.9 |    33.8% | $0.38 |    $0.09 |     3.5 |
|  20 | codex  |        4 |   1 |       74 |  43 |  13 |      141.6 |   67.6 |    31.1% | $0.28 |    $0.09 |     2.7 |
|  21 | codex  |        6 |   2 |       76 |  44 |  11 |      159.8 |   83.8 |    30.7% | $0.42 |    $0.10 |     4.7 |
|  22 | codex  |        5 |   1 |       77 |  45 |  10 |      173.6 |   96.6 |    30.4% | $0.33 |    $0.10 |     2.6 |
|  23 | codex  |        5 |   0 |       77 |  43 |  12 |      150.7 |   73.7 |    28.0% | $0.35 |    $0.11 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       10.8 |    1.8 |     9.0% |       – |
| all sources | Chao2     |        23 |       77 |       23.0 |   73.7 |    28.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                              | where                                                                                                       | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Motion patches retain every distinct channel name for the lifetime of the module                                    | src/values/motion/motion.ts:65 (MotionPatch constructor)                                                    |     1 |     5 | medium   |
| D2  | Sparse keyframes invent a stop for channels named after Object.prototype properties                                 | src/values/motion/patch.ts:138 (build)                                                                      |     1 |     3 | low      |
| D3  | Spring starts moving when its default start and target come from a sampled callback                                 | src/values/motion/motion.ts:197 (SpringShape constructor)                                                   |     1 |     4 | medium   |
| D4  | A reflecting glide can calculate its rest and its trajectory against different bounds                               | src/values/motion/motion.ts:234 (GlideShape.aim)                                                            |     1 |     3 | low      |
| D5  | An infinite tween duration is accepted and the subject never advances                                               | src/values/motion/motion.ts:320 (TweenShape.ms)                                                             |     1 |     3 | low      |
| D6  | Mutating a standalone keyframe sample changes later samples of the patch                                            | src/values/motion/patch.ts:548 (keys.at)                                                                    |     1 |     1 | medium   |
| D7  | A retarget can reverse direction when its channel lerp is nonlinear                                                 | src/values/motion/patch.ts:366 (read)                                                                       |     1 |     3 | medium   |
| D8  | Standalone key reads drop an own channel named __proto__                                                            | src/values/motion/patch.ts:493 (readKeys)                                                                   |     1 |     3 | low      |
| D9  | Numeric keyframe channel names reach option callbacks as strings                                                    | src/values/motion/patch.ts:537 (keys)                                                                       |     1 |     1 | low      |
| D10 | A nested motion read can replace the result of the outer read                                                       | src/values/motion/motion.ts:111 (MotionPatch.read)                                                          |     1 |     1 | low      |
| D11 | A key patch's kit silently overrides the receiving mix's interpolator                                               | src/values/motion/patch.ts:149 (build)                                                                      |     1 |     2 | medium   |
| D12 | Reading an array-valued keyframe endpoint exposes a mutable value that can change future playback.                  | src/values/motion/patch.ts:345 (read)                                                                       |     2 |     2 | medium   |
| D13 | A copied keys patch can pick up stop edits the original ignores.                                                    | src/values/motion/patch.ts:544 (keys)                                                                       |     2 |     1 | medium   |
| D14 | Same-phase keyframes select different winners at the beginning and end.                                             | src/values/motion/patch.ts:220 (locate)                                                                     |     3 |     1 | medium   |
| D15 | The glide factory documents spring-back for edge modes that stop or reflect.                                        | src/values/motion/motion.ts:363 (glide)                                                                     |     3 |     1 | low      |
| D16 | An interior keyframe's segment interpolation can fail to land on the keyframe's declared value                      | src/values/motion/patch.ts:288 (segment), src/values/motion/patch.ts:319 (readNumber)                       |     4 |     1 | medium   |
| D17 | A reflecting glide can come to rest on a wall while substantial speed remains                                       | src/values/motion/motion.ts:245 (GlideShape.aim)                                                            |     4 |     1 | low      |
| D18 | A tween's reported easing spec can change without its actual motion changing                                        | src/values/motion/motion.ts:315 (TweenShape constructor), src/values/motion/motion.ts:321 (TweenShape.spec) |     4 |     1 | low      |
| D19 | The glide factory's edge options can be silently ignored                                                            | src/values/motion/motion.ts:390 (glide)                                                                     |     4 |     2 | low      |
| D20 | Keyframes silently discard symbol-keyed channels                                                                    | src/values/motion/patch.ts:496 (keys)                                                                       |     5 |     2 | low      |
| D21 | Nested keyframe values the caller authored are not copied, so editing them afterward changes an existing patch      | src/values/motion/patch.ts:498 (keys)                                                                       |     5 |     1 | medium   |
| D22 | The keyframe sampler throws when it is detached and passed as a callback                                            | src/values/motion/patch.ts:513 (keys)                                                                       |     5 |     1 | low      |
| D23 | A finite channel delay on an infinite keyframe patch makes its samples NaN                                          | src/values/motion/patch.ts:223 (shift)                                                                      |     6 |     2 | low      |
| D24 | A keyframe patch exposes mutable easing data that can be edited to disagree with its actual playback                | src/values/motion/patch.ts:565 (given)                                                                      |     6 |     1 | low      |
| D25 | A nested probe during a keyframe read overwrites a vector already written into the outer keyframe sample            | src/values/motion/patch.ts:425 (readKeys)                                                                   |     7 |     1 | medium   |
| D26 | A face track gives the wrong heading when the path uses a custom interpolator                                       | src/values/motion/key-face.ts:73 (faceTrack)                                                                |     8 |     5 | medium   |
| D27 | An interior stop can select an incoming heading the subject never traveled                                          | src/values/motion/key-face.ts:133 (directionAt)                                                             |     8 |     1 | low      |
| D28 | Prototype methods are mistaken for handles on otherwise straight tracks                                             | src/values/motion/patch.ts:227 (build)                                                                      |     8 |     1 | low      |
| D29 | A retarget turns off whole-path pacing for the entire position track                                                | src/values/motion/patch.ts:329 (read)                                                                       |     8 |     4 | medium   |
| D30 | Copying a faced patch to follow a different channel can crash at sample time                                        | src/values/motion/patch.ts:456 (builtOf)                                                                    |     8 |     4 | medium   |
| D31 | A face can use a heading from an instantaneous keyframe jump                                                        | src/values/motion/key-face.ts:159 (around)                                                                  |     8 |     1 | low      |
| D32 | Whole-path pacing can skip both endpoint key values                                                                 | src/values/motion/patch.ts:329 (read)                                                                       |     8 |     5 | medium   |
| D33 | A face can write a number into a nonnumeric pose field                                                              | src/values/motion/key-face.ts:27 (KeyFace)                                                                  |     8 |     3 | medium   |
| D34 | A typed edit to a published keyframe matrix makes patch copies play differently from the original                   | src/values/motion/patch.ts:526 (keys)                                                                       |     8 |     2 | medium   |
| D35 | Keyframe deltas drop non-enumerable own channels before building tracks                                             | src/values/motion/patch.ts:519 (keys)                                                                       |     8 |     1 | low      |
| D36 | An explicit delay for a face channel is silently discarded                                                          | src/values/motion/key-face.ts:86 (faceTrack)                                                                |     8 |     3 | medium   |
| D37 | A retarget can depart along an axis that was stationary                                                             | src/values/motion/key-bend.ts:80 (bendKey)                                                                  |     9 |     3 | medium   |
| D38 | A retarget drops the incoming handle on its first positive stop                                                     | src/values/motion/patch.ts:351 (read)                                                                       |     9 |     2 | medium   |
| D39 | A copied patch silently drops a face option added to it                                                             | src/values/motion/patch.ts:205 (build)                                                                      |     9 |     1 | medium   |
| D40 | Standalone samples expose plain-object stop values, so mutating a sample can change the patch                       | src/values/motion/patch.ts:482 (keyCopy)                                                                    |     9 |     3 | medium   |
| D41 | A remapped retarget can jump away from the current value on its first frame                                         | src/values/motion/key-segment.ts:101 (segment)                                                              |     9 |     2 | medium   |
| D42 | Prototype-defined channel option methods disappear from the original keys patch                                     | src/values/motion/patch.ts:532 (keys)                                                                       |     9 |     1 | low      |
| D43 | Retarget bending can return a non-unit quaternion                                                                   | src/values/motion/key-bend.ts:75 (bendKey)                                                                  |    11 |     1 | medium   |
| D44 | Incompatible vector stops silently discard authored handles                                                         | src/values/motion/patch.ts:251 (build)                                                                      |    11 |     1 | low      |
| D45 | Path-paced facing turns before the corresponding position segment on a current start                                | src/values/motion/key-face.ts:117 (directionAt)                                                             |    12 |     1 | medium   |
| D46 | Facing switches to the outgoing direction at an interior standstill                                                 | src/values/motion/key-face.ts:141 (spanWay)                                                                 |    12 |     1 | low      |
| D47 | Keyframe interpolation callbacks can return values of the wrong channel type                                        | src/values/motion/patch.ts:133 (KeysOptions)                                                                |    12 |     1 | medium   |
| D48 | A paced Bézier retarget subtracts a starting velocity the sampler never produces                                    | src/values/motion/key-bend.ts:84 (derivativeAt)                                                             |    13 |     5 | medium   |
| D49 | Handles on a partial keyframe silently disappear when it omits their channel                                        | src/values/motion/patch.ts:226 (build)                                                                      |    13 |     3 | low      |
| D50 | A paced retarget can face away from its motion after the first stop                                                 | src/values/motion/patch.ts:469 (readKeys)                                                                   |    13 |     3 | medium   |
| D51 | A nullable keyframe channel passes null to a lerp typed to receive a value                                          | src/values/motion/patch.ts:390 (read)                                                                       |    13 |     2 | medium   |
| D52 | Function patches call options methods with the wrong receiver                                                       | src/values/motion/patch.ts:76 (patch)                                                                       |    13 |     2 | medium   |
| D53 | A copied keyframe patch can reevaluate channel options and play a different curve from the original                 | src/values/motion/patch.ts:617 (given)                                                                      |    14 |     1 | medium   |
| D54 | Keyframe paths turn quaternion channels into component-wise vectors                                                 | src/values/motion/patch.ts:380 (read)                                                                       |    14 |     1 | medium   |
| D55 | Velocity matching on a retarget emits values a numeric replacement channel never produces                           | src/values/motion/key-bend.ts:110 (bendKey)                                                                 |    14 |     2 | medium   |
| D56 | Velocity matching bends a clamped path using a departure speed the path never has                                   | src/values/motion/key-bend.ts:88 (derivativeAt)                                                             |    14 |     1 | medium   |
| D57 | A class-backed face configuration loses its channel names                                                           | src/values/motion/patch.ts:621 (given)                                                                      |    14 |     3 | low      |
| D58 | Sampling a retarget's derivative can overwrite the current interpolated value                                       | src/values/motion/patch.ts:397 (read)                                                                       |    14 |     1 | medium   |
| D59 | Standalone array keyframes can miss their eased endpoint                                                            | src/values/motion/patch.ts:156 (interpolate)                                                                |    15 |     1 | medium   |
| D60 | Editing a typed-array stop through patch.keys changes playback only for copies of the patch, not the original       | src/values/motion/patch.ts:580 (keys)                                                                       |    15 |     1 | medium   |
| D61 | A custom lerp that jumps at its start can send a retarget far outside its authored values                           | src/values/motion/key-bend.ts:39 (startDerivative)                                                          |    15 |     1 | medium   |
| D62 | Symbol-keyed metadata inside a plain-object keyframe value is lost when the value is copied                         | src/values/motion/patch.ts:554 (deepCopy)                                                                   |    15 |     3 | medium   |
| D63 | A paced path can stop honoring a valid overshooting easing when a handle is added                                   | src/values/motion/key-segment.ts:168 (place)                                                                |    16 |     1 | medium   |
| D64 | Mutating a patch's input writes array can make an active voice settle while it is still contributing                | src/values/motion/patch.ts:66 (patch)                                                                       |    16 |     1 | medium   |
| D65 | Retargeting uses an old starting slope after a custom easing changes                                                | src/values/motion/patch.ts:395 (read)                                                                       |    16 |     1 | medium   |
| D66 | A terminal jump loses its final value when the channel has no earlier stop                                          | src/values/motion/key-segment.ts:54 (locate)                                                                |    16 |     1 | medium   |
| D67 | An omitted keyframe value can require an unrelated kit channel                                                      | src/values/motion/patch.ts:586 (keys)                                                                       |    16 |     1 | low      |
| D68 | The last interpolated array stays reachable after its mix is discarded                                              | src/values/motion/patch.ts:405 (lastRead)                                                                   |    17 |     1 | low      |
| D69 | A delayed retarget leaves at the wrong speed if its clock changes during the wait                                   | src/values/motion/patch.ts:476 (readKeys)                                                                   |    18 |     1 | medium   |
| D70 | Snapshotting a class-provided handle drops its control offset                                                       | src/values/motion/patch.ts:582 (keys)                                                                       |    18 |     1 | low      |
| D71 | A nested probe from a vector lerp can corrupt a face heading                                                        | src/values/motion/patch.ts:469 (readKeys)                                                                   |    18 |     1 | medium   |
| D72 | Two keyed channels can end up with the same interpolated vector                                                     | src/values/motion/patch.ts:577 (readKeys)                                                                   |    19 |     2 | medium   |
| D73 | A partial patch kit treats an inherited property as a vector channel                                                | src/values/motion/patch.ts:305 (build)                                                                      |    19 |     5 | low      |
| D74 | A repeated endpoint cancels easing overshoot on only one side of a paced path                                       | src/values/motion/key-segment.ts:168 (place)                                                                |    19 |     5 | medium   |
| D75 | Pacing bypasses a vector lerp that limits overshoot                                                                 | src/values/motion/patch.ts:381 (plainPath)                                                                  |    19 |     5 | medium   |
| D76 | Reusing an options array changes which host fields an existing patch records                                        | src/values/motion/patch.ts:90 (patch)                                                                       |    19 |     3 | medium   |
| D77 | Mutating a Date inside a keyframe stop changes an already built keys patch, because deepCopy does not copy the Date | src/values/motion/patch.ts:682 (deepCopy)                                                                   |    20 |     1 | medium   |
| D78 | A replacement stop list hides an orphan handle from validation, so the handle is silently ignored                   | src/values/motion/patch.ts:252 (build)                                                                      |    21 |     2 | low      |
| D79 | Keyframe interpolation calls a custom channel's method detached from its receiver                                   | src/values/motion/patch.ts:509 (read)                                                                       |    21 |     1 | medium   |
| D80 | A custom straight-axis channel cannot use an arrival handle on a single retarget destination                        | src/values/motion/patch.ts:377 (plainPath)                                                                  |    22 |     1 | medium   |
| D81 | A jump-start tween can report landed one step before its sampled pose arrives                                       | src/values/motion/landing.ts:32 (motionLanded)                                                              |     – |     0 | low      |
| D82 | Seeking back over a committed stop can make landsIn report Infinity                                                 | src/values/motion/landing.ts:63 (motionLandsIn)                                                             |     – |     0 | medium   |
| D83 | A shared patch can keep a voice from ever reporting that it landed                                                  | src/values/motion/landing.ts:14 (motionLanded)                                                              |     – |     0 | medium   |
| D84 | An unread staggered spring can count as landed while rewound before its start                                       | src/values/motion/landing.ts:45 (freshLanded)                                                               |     – |     0 | medium   |
| D85 | Landing queries miss a tween's final plateau when it uses a linear easing                                           | src/values/motion/landing.ts:10 (motionLanded)                                                              |     – |     0 | medium   |
| D86 | A stationary tween reports moving for its full duration                                                             | src/values/motion/landing.ts:34 (motionLanded)                                                              |     – |     0 | medium   |
