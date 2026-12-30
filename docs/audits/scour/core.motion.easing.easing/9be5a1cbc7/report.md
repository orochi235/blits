# core.motion.easing.easing: saturation

Repeated blind reviews of the area `core.motion.easing.easing` (3 files, 828 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.43. `skulkr ledger report core.motion.easing.easing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.19 |    $0.01 |     1.9 |
|   2 | codex  |       13 |   3 |       16 |   6 |  10 |       16.9 |    0.9 |     5.3% | $0.24 |    $0.03 |     2.3 |
|   3 | codex  |       13 |   3 |       19 |   7 |   4 |       23.1 |    4.1 |    11.4% | $0.24 |    $0.04 |     1.9 |
|   4 | codex  |       10 |   3 |       22 |  10 |   4 |       31.4 |    9.4 |    18.8% | $0.50 |    $0.05 |     3.3 |
|   5 | codex  |        8 |   5 |       27 |  14 |   5 |       42.7 |   15.7 |    24.7% | $0.47 |    $0.06 |     2.3 |
|   6 | codex  |        9 |   1 |       28 |  10 |   9 |       32.6 |    4.6 |    13.4% | $0.44 |    $0.07 |     2.2 |
|   7 | codex  |        9 |   9 |       37 |  19 |   9 |       54.2 |   17.2 |    25.6% | $0.37 |    $0.07 |     2.5 |
|   8 | codex  |        6 |   2 |       39 |  17 |  13 |       48.7 |    9.7 |    19.9% | $0.21 |    $0.07 |     1.3 |
|   9 | codex  |        8 |   2 |       41 |  16 |  13 |       49.8 |    8.8 |    17.0% | $0.32 |    $0.07 |     2.2 |
|  10 | codex  |        7 |   2 |       43 |  17 |  11 |       54.8 |   11.8 |    17.5% | $0.32 |    $0.08 |     2.0 |
|  11 | codex  |        7 |   1 |       44 |  15 |  14 |       51.3 |    7.3 |    13.6% | $0.32 |    $0.08 |     2.0 |
|  12 | codex  |        6 |   6 |       50 |  21 |  14 |       64.4 |   14.4 |    18.9% | $0.38 |    $0.08 |     2.7 |
|  13 | codex  |        7 |   2 |       52 |  18 |  19 |       59.9 |    7.9 |    14.4% | $0.39 |    $0.08 |     2.7 |
|  14 | codex  |        8 |   3 |       55 |  21 |  14 |       69.6 |   14.6 |    16.7% | $0.42 |    $0.09 |     2.9 |
|  15 | codex  |        6 |   2 |       57 |  23 |  14 |       74.6 |   17.6 |    17.6% | $0.30 |    $0.09 |     1.9 |
|  16 | codex  |        7 |   1 |       58 |  22 |  16 |       72.2 |   14.2 |    15.8% | $0.35 |    $0.09 |     2.2 |
|  17 | codex  |        4 |   4 |       62 |  26 |  16 |       81.9 |   19.9 |    18.4% | $0.28 |    $0.09 |     2.7 |
|  18 | codex  |        5 |   2 |       64 |  25 |  19 |       79.5 |   15.5 |    16.9% | $0.24 |    $0.09 |     2.2 |
|  19 | codex  |        4 |   1 |       65 |  25 |  18 |       81.4 |   16.4 |    16.5% | $0.28 |    $0.10 |     2.7 |
|  20 | codex  |        5 |   0 |       65 |  24 |  17 |       81.1 |   16.1 |    15.4% | $0.29 |    $0.10 |     3.0 |
|  21 | codex  |        5 |   2 |       67 |  26 |  17 |       85.9 |   18.9 |    16.3% | $0.24 |    $0.10 |     2.7 |
|  22 | codex  |        3 |   3 |       70 |  29 |  17 |       93.6 |   23.6 |    18.0% | $0.26 |    $0.10 |     2.1 |
|  23 | codex  |        4 |   3 |       73 |  31 |  18 |       98.5 |   25.5 |    18.8% | $0.26 |    $0.10 |     2.3 |
|  24 | codex  |        5 |   1 |       74 |  29 |  20 |       94.1 |   20.1 |    16.9% | $0.29 |    $0.10 |     2.7 |
|  25 | codex  |        4 |   0 |       74 |  28 |  19 |       93.8 |   19.8 |    16.0% | $0.29 |    $0.11 |     2.3 |
|  26 | codex  |        4 |   0 |       74 |  27 |  20 |       91.5 |   17.5 |    15.1% | $0.30 |    $0.11 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        26 |       74 |       26.0 |   17.5 |    15.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                     | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Inherited object properties pass easing-name validation                                        | src/values/motion/easing/easing.ts:228 (curve)            |     1 |     3 | low      |
| D2  | A small CSS linear start jump is interpreted as a finite slope                                 | src/values/motion/easing/easing.ts:117 (startSlope)       |     1 |     1 | low      |
| D3  | Inverting an owner remap misses the start of a final plateau                                   | src/values/motion/easing/remap.ts:93 (ownTime)            |     1 |     3 | medium   |
| D4  | An owner remap can pass validation while reversing its children's clock                        | src/values/motion/easing/remap.ts:43 (forward)            |     1 |     3 | medium   |
| D5  | Bézier inversion can accept a point far from the requested output                              | src/values/motion/easing/easing.ts:58 (bezier)            |     1 |     2 | medium   |
| D6  | A tween can report that it landed while its easing still has motion ahead                      | src/values/motion/easing/tweened.ts:65 (eased)            |     1 |     3 | medium   |
| D7  | Retrying a failed easing evaluation returns a stale sample                                     | src/values/motion/easing/tweened.ts:27 (left)             |     1 |     3 | low      |
| D8  | A frozen-before function patch cannot be read at negative voice time                           | src/values/motion/easing/velocity.ts:79 (fnRead)          |     1 |     2 | medium   |
| D9  | A function patch's velocity method loses its receiver                                          | src/values/motion/easing/velocity.ts:112 (fnRead)         |     1 |     2 | low      |
| D10 | A remapped function patch can report zero velocity while its elapsed time moves                | src/values/motion/easing/velocity.ts:91 (fnRead)          |     1 |     3 | medium   |
| D11 | Copying a wave with a different depth channel leaves its declared writes stale                 | src/values/motion/easing/wave.ts:102 (wave)               |     1 |     3 | medium   |
| D12 | A stepped remap lends a velocity spike just before its jump                                    | src/values/motion/easing/velocity.ts:126 (remapSlope)     |     1 |     1 | medium   |
| D13 | An undefined optional wave depth produces NaN                                                  | src/values/motion/easing/wave.ts:73 (planOf)              |     1 |     3 | medium   |
| D14 | A CSS linear easing extrapolates a doubled first stop from the wrong side                      | src/values/motion/easing/easing.ts:207 (linearCurve)      |     2 |     2 | medium   |
| D15 | A steep continuous linear easing is treated as a jump during retargeting                       | src/values/motion/easing/easing.ts:123 (startSlope)       |     2 |     1 | low      |
| D16 | A function patch reports motion on the first frame of an end freeze                            | src/values/motion/easing/velocity.ts:89 (fnRead)          |     2 |     1 | medium   |
| D17 | Latest-frame reads miss function patches running backward without a first pass                 | src/values/motion/easing/velocity.ts:78 (fnRead)          |     3 |     1 | medium   |
| D18 | A function-patch read loses shared keep state during initialization                            | src/values/motion/easing/velocity.ts:103 (fnRead)         |     3 |     1 | medium   |
| D19 | Tween velocity spikes before a step that has yet to happen                                     | src/values/motion/easing/tweened.ts:57 (eased)            |     3 |     1 | medium   |
| D20 | A nested motion read turns off velocity for the outer tween                                    | src/values/motion/easing/tweened.ts:14 (sloped)           |     4 |     2 | low      |
| D21 | An explicit function-patch read throws before the voice meets its subject                      | src/values/motion/easing/velocity.ts:103 (fnRead)         |     4 |     3 | medium   |
| D22 | A function patch loses handle and tagged velocity reads while sharing subject records          | src/values/motion/easing/velocity.ts:79 (fnRead)          |     4 |     2 | medium   |
| D23 | A stepped owner remap reports a running child clock on the approach to a jump                  | src/values/motion/easing/remap.ts:119 (childSpeed)        |     5 |     2 | low      |
| D24 | A second wave built from edited options keeps the first wave's depth                           | src/values/motion/easing/wave.ts:63 (planOf)              |     5 |     2 | low      |
| D25 | An easing object can silently pick a different easing than its steps describe                  | src/values/motion/easing/easing.ts:246 (curve)            |     5 |     2 | low      |
| D26 | A velocity query reports motion before the subject's first frame                               | src/values/motion/easing/velocity.ts:36 (readOf)          |     5 |     1 | low      |
| D27 | Named CSS easings skip the exact starting slope that identical Bézier objects use              | src/values/motion/easing/easing.ts:87 (named)             |     5 |     1 | low      |
| D28 | Reading a function patch's velocity can change the kept state of the live subject              | src/values/motion/easing/velocity.ts:107 (fnRead)         |     6 |     1 | medium   |
| D29 | A 22-step easing takes its fifteenth jump late                                                 | src/values/motion/easing/easing.ts:175 (stepsCurve)       |     7 |     2 | medium   |
| D30 | An owner rejects linear curves that only reverse outside its pass                              | src/values/motion/easing/monotone.ts:9 (forwardCurve)     |     7 |     3 | low      |
| D31 | Owner clock speed reports movement on a flat segment near a corner                             | src/values/motion/easing/remap.ts:138 (childSpeed)        |     7 |     4 | medium   |
| D32 | Tween velocity spikes before a jump in a linear easing                                         | src/values/motion/easing/tweened.ts:54 (eased)            |     7 |     5 | medium   |
| D33 | Function patch velocity spikes before a jump in its remap                                      | src/values/motion/easing/remap.ts:81 (remapSlope)         |     7 |     4 | medium   |
| D34 | A remapped subject lends velocity after its own final pass                                     | src/values/motion/easing/velocity.ts:130 (fnRead)         |     7 |     1 | medium   |
| D35 | Explicit function reads before the first probe report a zero weight for a named subject        | src/values/motion/easing/velocity.ts:146 (fnRead)         |     7 |     1 | low      |
| D36 | A wave's accepted symbol depth silently produces no output                                     | src/values/motion/easing/wave.ts:26 (WaveOptions.depth)   |     7 |     3 | low      |
| D37 | A wave's exposed options can disagree with the CPU plan and with a copy                        | src/values/motion/easing/wave.ts:114 (wave at)            |     7 |     2 | low      |
| D38 | A backward remap inverse can return the entrance of a step plateau                             | src/values/motion/easing/remap.ts:109 (ownTime)           |     8 |     1 | medium   |
| D39 | A velocity callback can overwrite the sampled vector value                                     | src/values/motion/easing/velocity.ts:149 (fnRead)         |     8 |     4 | medium   |
| D40 | Same-moment replacements lose a function patch's starting velocity                             | src/values/motion/easing/velocity.ts:65 (readOf)          |     9 |     2 | medium   |
| D41 | A custom easing's steep finite start is treated as a jump                                      | src/values/motion/easing/easing.ts:155 (startSlope)       |     9 |     2 | low      |
| D42 | Owner validation rejects forward linear curves that contain an invisible duplicate stop        | src/values/motion/easing/monotone.ts:10 (forwardCurve)    |    10 |     1 | low      |
| D43 | A wave advertises a __proto__ write that its standalone callback omits                         | src/values/motion/easing/wave.ts:117 (wave)               |    10 |     2 | low      |
| D44 | A stepped owner reports average clock speed exactly when its initial plateau starts            | src/values/motion/easing/remap.ts:131 (childSpeed)        |    11 |     1 | medium   |
| D45 | A backward remapped voice reports zero velocity as it leaves its final endpoint                | src/values/motion/easing/velocity.ts:134 (fnRead)         |    12 |     5 | medium   |
| D46 | Same-frame replacements miss a linear tween's starting velocity                                | src/values/motion/easing/velocity.ts:69 (readOf)          |    12 |     3 | medium   |
| D47 | A tween read backward at its endpoint loses the incoming slope                                 | src/values/motion/easing/tweened.ts:50 (eased)            |    12 |     5 | medium   |
| D48 | Function easings ignore travel direction when measuring the slope at a corner                  | src/values/motion/easing/easing.ts:176 (slopeAt)          |    12 |     5 | medium   |
| D49 | A zero-length remap with a nonempty window holds its start indefinitely                        | src/values/motion/easing/remap.ts:34 (remapFor)           |    12 |     1 | medium   |
| D50 | At a backward loop seam, a remapped velocity read mixes two passes                             | src/values/motion/easing/velocity.ts:158 (fnRead)         |    12 |     5 | medium   |
| D51 | A jump in a custom remap reports a large velocity on a stationary plateau                      | src/values/motion/easing/easing.ts:178 (slopeAt)          |    13 |     1 | medium   |
| D52 | A pending tagged voice can make an otherwise unambiguous velocity query throw                  | src/values/motion/easing/velocity.ts:268 (channelUnder)   |    13 |     2 | medium   |
| D53 | A one-pass source lookup wraps a playhead before the start into the end of the pass            | src/values/motion/easing/remap.ts:162 (sourceAt)          |    14 |     2 | medium   |
| D54 | A stepped owner treats an immediate backward jump as a hold                                    | src/values/motion/easing/remap.ts:142 (childStands)       |    14 |     1 | medium   |
| D55 | A vertical custom easing can force a large wrong-way bend into a retarget                      | src/values/motion/easing/easing.ts:147 (startSlope)       |    14 |     1 | medium   |
| D56 | An owner can report that it reaches a step before its clock takes that step                    | src/values/motion/easing/remap.ts:123 (ownTime)           |    15 |     1 | medium   |
| D57 | A projected replacement motion read misses retargets already applied to its visible pose       | src/values/motion/easing/velocity.ts:53 (readOf)          |    15 |     1 | medium   |
| D58 | A velocity read gives callbacks the live patch state                                           | src/values/motion/easing/velocity.ts:147 (fnRead)         |    16 |     1 | medium   |
| D59 | An owner remap can pass validation and then turn its children's clock backward at the end      | src/values/motion/easing/remap.ts:54 (forward)            |     – |     0 | low      |
| D60 | Owner remaps can accept a backward turn that falls between validation samples                  | src/values/motion/easing/remap.ts:63 (sampledForward)     |    26 |     1 | medium   |
| D61 | A sampled remap can discard a peak that it directly observed                                   | src/values/motion/easing/stretches.ts:127 (sampled)       |    17 |     2 | medium   |
| D62 | A sampled remap assigns the end of a hold to the next stretch                                  | src/values/motion/easing/stretches.ts:142 (turnOf)        |    17 |     5 | medium   |
| D63 | A quadratic release from a hold reports negative child speed before it moves                   | src/values/motion/easing/easing.ts:209 (sideSlope)        |    17 |     4 | medium   |
| D64 | A callback's instantaneous jump becomes a descent lasting a quarter of the pass                | src/values/motion/easing/stretches.ts:129 (sampled)       |    17 |     4 | medium   |
| D65 | A reversing jump loses its zero-length stretch when the curve keeps going in the new direction | src/values/motion/easing/stretches.ts:47 (remapStretches) |    18 |     4 | medium   |
| D66 | A power easing that starts at rest makes a velocity-matched retarget kick backward             | src/values/motion/easing/easing.ts:159 (startSlope)       |    18 |     1 | medium   |
| D67 | A Bézier cusp reports the same positive speed in both directions                               | src/values/motion/easing/easing.ts:188 (slopeAt)          |    19 |     1 | medium   |
| D68 | A packed step owner can report motion before it reaches the jump                               | src/values/motion/easing/remap.ts:161 (childStands)       |    21 |     1 | low      |
| D69 | Checking a flat function remap can call its easing outside the pass                            | src/values/motion/easing/remap.ts:161 (childStands)       |    21 |     1 | low      |
| D70 | A tween's landing check misses a hold at 1 when later linear stops are outside the pass        | src/values/motion/easing/easing.ts:433 (linearCurve)      |    22 |     4 | medium   |
| D71 | Backward velocity at a function remap jump uses the source on the wrong side                   | src/values/motion/easing/easing.ts:190 (valueBelow)       |    22 |     4 | medium   |
| D72 | A cosine release is treated as a stationary owner at the pass start                            | src/values/motion/easing/easing.ts:224 (slopeAt)          |    22 |     2 | low      |
| D73 | A slowly releasing function remap reports motion while still on its hold                       | src/values/motion/easing/easing.ts:291 (sideSlope)        |    23 |     2 | medium   |
| D74 | A clamped owner remap reports child motion along a flat clock                                  | src/values/motion/easing/remap.ts:149 (childSpeed)        |    23 |     4 | medium   |
| D75 | A packed reversal can be reported before the source actually jumps                             | src/values/motion/easing/stretches.ts:66 (place)          |    23 |     1 | low      |
| D76 | A tween with a linear easing can still report motion after it has reached its duration         | src/values/motion/easing/easing.ts:437 (linearCurve)      |    24 |     2 | medium   |
| D77 | A numbered channel is declared as a string in the patch's writes                               | src/values/motion/easing/wave.ts:136 (wave)               |     – |     0 | low      |
| D78 | A wave can write values outside a channel's numeric literal type                               | src/values/motion/easing/wave.ts:27 (WaveOptions)         |     – |     0 | low      |
| D79 | A copied wave can play against a different kit from the one cue checks                         | src/values/motion/easing/wave.ts:89 (planOf)              |     – |     0 | medium   |
| D80 | A copied wave bypasses validation of its starting phase                                        | src/values/motion/easing/wave.ts:71 (planOf)              |     – |     0 | low      |
| D81 | A wave for an output with no numeric channels accepts nonnumeric depths                        | src/values/motion/easing/wave.ts:26 (WaveOptions)         |     – |     0 | low      |
| D82 | A numeric depth supplied through a class getter is silently dropped                            | src/values/motion/easing/wave.ts:113 (wave)               |     – |     0 | low      |
| D83 | Calling a copied wave's sampler without its receiver plays the original wave                   | src/values/motion/easing/wave.ts:125 (at)                 |     – |     0 | low      |
| D84 | Editing a caller-owned kit after a wave is planned changes that wave's cue compatibility       | src/values/motion/easing/wave.ts:136 (wave)               |     – |     0 | medium   |
| D85 | A new patch copy can inherit an older copy's cached wave plan                                  | src/values/motion/easing/wave.ts:92 (planOf)              |     – |     0 | medium   |
| D86 | Constructing a wave drops inherited option values that a patch copy honors                     | src/values/motion/easing/wave.ts:140 (wave)               |     – |     0 | low      |
| D87 | A copied wave can take its rest from an inherited kit channel                                  | src/values/motion/easing/wave.ts:107 (planOf)             |     – |     0 | low      |
| D88 | A backward square wave takes opposite sides of its midpoint on CPU and GPU                     | src/values/motion/easing/wave.ts:151 (at)                 |     – |     0 | medium   |
