# core.motion.easing.velocity: saturation

Repeated blind reviews of the area `core.motion.easing.velocity` (3 files, 765 lines) at the frozen commit
`e6856ffd29`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.95). The next defect should cost about $0.36. `skulkr ledger report core.motion.easing.velocity` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.27 |    $0.09 |     2.3 |
|   2 | codex  |        5 |   4 |        7 |   6 |   1 |       10.8 |    3.8 |    56.3% | $0.35 |    $0.09 |     2.8 |
|   3 | codex  |        4 |   2 |        9 |   6 |   3 |       13.0 |    4.0 |    33.3% | $0.29 |    $0.10 |     2.7 |
|   4 | codex  |        3 |   1 |       10 |   6 |   3 |       14.5 |    4.5 |    30.0% | $0.32 |    $0.12 |     2.8 |
|   5 | codex  |        4 |   1 |       11 |   6 |   2 |       18.2 |    7.2 |    27.1% | $0.35 |    $0.14 |     3.0 |
|   6 | codex  |        3 |   0 |       11 |   6 |   1 |       17.3 |    6.3 |    26.8% | $0.37 |    $0.18 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       22 |       50.2 |   28.2 |    23.3% |       – |
| all sources | Chao2     |        15 |       22 |        6.0 |   28.2 |    23.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                    | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | A numbered channel is declared as a string in the patch's writes                          | src/values/motion/easing/wave.ts:136 (wave)              |     – |     0 | low      |
| D2  | A wave can write values outside a channel's numeric literal type                          | src/values/motion/easing/wave.ts:27 (WaveOptions)        |     – |     0 | low      |
| D3  | A copied wave can play against a different kit from the one cue checks                    | src/values/motion/easing/wave.ts:89 (planOf)             |     – |     0 | medium   |
| D4  | A copied wave bypasses validation of its starting phase                                   | src/values/motion/easing/wave.ts:71 (planOf)             |     – |     0 | low      |
| D5  | A wave for an output with no numeric channels accepts nonnumeric depths                   | src/values/motion/easing/wave.ts:26 (WaveOptions)        |     – |     0 | low      |
| D6  | A numeric depth supplied through a class getter is silently dropped                       | src/values/motion/easing/wave.ts:113 (wave)              |     – |     0 | low      |
| D7  | Calling a copied wave's sampler without its receiver plays the original wave              | src/values/motion/easing/wave.ts:125 (at)                |     1 |     2 | low      |
| D8  | Editing a caller-owned kit after a wave is planned changes that wave's cue compatibility  | src/values/motion/easing/wave.ts:136 (wave)              |     – |     0 | medium   |
| D9  | A new patch copy can inherit an older copy's cached wave plan                             | src/values/motion/easing/wave.ts:92 (planOf)             |     – |     0 | medium   |
| D10 | Constructing a wave drops inherited option values that a patch copy honors                | src/values/motion/easing/wave.ts:140 (wave)              |     – |     0 | low      |
| D11 | A copied wave can take its rest from an inherited kit channel                             | src/values/motion/easing/wave.ts:107 (planOf)            |     – |     0 | low      |
| D12 | A backward square wave takes opposite sides of its midpoint on CPU and GPU                | src/values/motion/easing/wave.ts:151 (at)                |     – |     0 | medium   |
| D13 | An owner remap can pass validation and then turn its children's clock backward at the end | src/values/motion/easing/remap.ts:54 (forward)           |     1 |     1 | low      |
| D14 | An omitted velocity throws for a channel named constructor                                | src/values/motion/easing/velocity.ts:200 (fnRead)        |     1 |     3 | medium   |
| D15 | A backward loop seam converts quaternion rates using the wrong rotation                   | src/values/motion/easing/velocity.ts:256 (velocityUnder) |     1 |     3 | medium   |
| D16 | Current-frame velocity reads lose a subject frozen at its start during reverse playback   | src/values/motion/easing/velocity.ts:149 (fnRead)        |     2 |     2 | medium   |
| D17 | A backward square wave can jump on different frames on CPU and GPU                        | src/values/motion/easing/wave.ts:84 (cycleAt)            |     2 |     3 | medium   |
| D18 | An explicit read of a frozen first frame asks for velocity in a nonexistent pass          | src/values/motion/easing/velocity.ts:168 (fnRead)        |     2 |     1 | medium   |
| D19 | A backward loop seam can use the new pass's cached derivative for the previous pass       | src/values/motion/easing/velocity.ts:195 (fnRead)        |     2 |     1 | medium   |
| D20 | Owner remaps can accept a backward turn that falls between validation samples             | src/values/motion/easing/remap.ts:63 (sampledForward)    |     3 |     1 | medium   |
| D21 | A backward read at a remap jump evaluates velocity on the wrong side of the jump          | src/values/motion/easing/velocity.ts:194 (fnRead)        |     3 |     4 | medium   |
| D22 | A finished staggered subject lends velocity while its last pose is held                   | src/values/motion/easing/velocity.ts:165 (fnRead)        |     4 |     1 | medium   |
| D23 | Distinct waves with inherited options reuse the first patch's snapshot                    | src/values/motion/easing/wave.ts:151 (wavePlanOf)        |     5 |     1 | low      |
| D24 | A tween can report that it landed while its easing still has motion ahead                 | src/values/motion/easing/tweened.ts:65 (eased)           |     – |     0 | medium   |
| D25 | Retrying a failed easing evaluation returns a stale sample                                | src/values/motion/easing/tweened.ts:27 (left)            |     – |     0 | low      |
| D26 | Tween velocity spikes before a step that has yet to happen                                | src/values/motion/easing/tweened.ts:57 (eased)           |     – |     0 | medium   |
| D27 | A nested motion read turns off velocity for the outer tween                               | src/values/motion/easing/tweened.ts:14 (sloped)          |     – |     0 | low      |
| D28 | Tween velocity spikes before a jump in a linear easing                                    | src/values/motion/easing/tweened.ts:54 (eased)           |     – |     0 | medium   |
| D29 | A tween read backward at its endpoint loses the incoming slope                            | src/values/motion/easing/tweened.ts:50 (eased)           |     – |     0 | medium   |
