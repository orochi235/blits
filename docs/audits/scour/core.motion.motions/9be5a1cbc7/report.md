# core.motion.motions: saturation

Repeated blind reviews of the area `core.motion.motions` (1 file, 919 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.1%). The next defect should cost about $0.39. `skulkr scour report core.motion.motions` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.34 |    $0.03 |     2.6 |
|   2 | codex  |        6 |   3 |       13 |  10 |   3 |       21.3 |    8.3 |    39.1% | $0.27 |    $0.05 |     1.8 |
|   3 | codex  |        9 |   2 |       15 |   8 |   4 |       20.3 |    5.3 |    21.3% | $0.28 |    $0.06 |     1.9 |
|   4 | codex  |        3 |   3 |       18 |  11 |   4 |       29.3 |   11.3 |    31.6% | $0.48 |    $0.08 |     3.9 |
|   5 | codex  |        4 |   2 |       20 |  11 |   6 |       28.1 |    8.1 |    27.0% | $0.58 |    $0.10 |     6.2 |
|   6 | codex  |        3 |   1 |       21 |  11 |   6 |       29.4 |    8.4 |    25.8% | $0.45 |    $0.11 |     6.1 |
|   7 | codex  |        3 |   1 |       22 |  10 |   7 |       28.1 |    6.1 |    20.8% | $0.54 |    $0.13 |     3.2 |
|   8 | codex  |        3 |   1 |       23 |  11 |   6 |       31.8 |    8.8 |    22.7% | $0.53 |    $0.15 |     2.9 |
|   9 | codex  |        5 |   1 |       24 |  10 |   7 |       30.3 |    6.3 |    18.1% | $0.52 |    $0.17 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       10 |       13.3 |    3.3 |    15.2% |       – |
| all sources | Chao2     |         9 |       24 |        9.0 |    6.3 |    18.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Landed status survives playback back into a moving stretch                                                         | src/values/motion/motions.ts:534 (landed)        |     1 |     2 | medium   |
| D2  | An easing that touches its endpoint early leaves landed status stuck true                                          | src/values/motion/motions.ts:543 (landed)        |     1 |     3 | medium   |
| D3  | Cueing an angle does not shorten the path of an existing stretch                                                   | src/values/motion/motions.ts:207 (cuedOn)        |     1 |     3 | medium   |
| D4  | Landed checks ignore an older stretch that is playing after a seek                                                 | src/values/motion/motions.ts:540 (landed)        |     1 |     2 | medium   |
| D5  | An undamped subject can hide a pending change from landsIn                                                         | src/values/motion/motions.ts:589 (landsIn)       |     1 |     1 | low      |
| D6  | A fresh stretch can reuse replacement velocity after the subject is released                                       | src/values/motion/motions.ts:309 (withLent)      |     1 |     1 | medium   |
| D7  | A nested wider read can make an outer read return the nested value                                                 | src/values/motion/motions.ts:645 (read)          |     1 |     2 | low      |
| D8  | A nested read can turn off the outer tween's velocity calculation                                                  | src/values/motion/motions.ts:655 (read)          |     1 |     3 | low      |
| D9  | A failed first stretch can set the axis count permanently                                                          | src/values/motion/motions.ts:281 (fresh)         |     1 |     1 | low      |
| D10 | Trace plans an unmet tween using a discarded first stretch                                                         | src/values/motion/motions.ts:795 (ahead)         |     1 |     2 | medium   |
| D11 | Replacement velocity keeps a dropped object subject strongly reachable.                                            | src/values/motion/motions.ts:303 (lend)          |     2 |     2 | medium   |
| D12 | A nested duration callback can change another subject's stored value kind.                                         | src/values/motion/motions.ts:255 (slot)          |     2 |     1 | low      |
| D13 | A rejected cue can change how a running patch aims its next stretch.                                               | src/values/motion/motions.ts:207 (cuedOn)        |     2 |     1 | medium   |
| D14 | A change for a subject outside the voice keeps the handle from landing.                                            | src/values/motion/motions.ts:535 (landed)        |     3 |     1 | medium   |
| D15 | landsIn overestimates the wait for a step-start tween.                                                             | src/values/motion/motions.ts:571 (landsIn)       |     3 |     1 | medium   |
| D16 | Tracing a string subject the patch has not seen yet leaves that subject's first stretches stored in the live patch | src/values/motion/motions.ts:786 (Motions.ahead) |     4 |     3 | medium   |
| D17 | Trace planning treats a tween change made while asleep as already released                                         | src/values/motion/motions.ts:794 (Motions.ahead) |     4 |     2 | medium   |
| D18 | A value set while asleep shows up in a motion read before the wake sync                                            | src/values/motion/motions.ts:641 (Motions.read)  |     4 |     4 | medium   |
| D19 | A motion callback can create two runs for the same subject                                                         | src/values/motion/motions.ts:284 (slot)          |     5 |     4 | medium   |
| D20 | A live probe applies a position change made while asleep before the waking sync                                    | src/values/motion/motions.ts:513 (sample)        |     5 |     3 | medium   |
| D21 | A direct read reports the subject as moving before its first stretch has started                                   | src/values/motion/motions.ts:639 (read)          |     6 |     2 | low      |
| D22 | Relisting GPU subjects leaves every old primitive ID in the motion's first-run cache                               | src/values/motion/motions.ts:371 (freshRun)      |     7 |     1 | medium   |
| D23 | A first run prepared for the GPU ignores the velocity a later replacement cue inherits                             | src/values/motion/motions.ts:344 (lend)          |     8 |     1 | medium   |
| D24 | Trace planning skips changes timed by creation when they follow a change made before the cue                       | src/values/motion/motions.ts:798 (ahead)         |     9 |     1 | medium   |
