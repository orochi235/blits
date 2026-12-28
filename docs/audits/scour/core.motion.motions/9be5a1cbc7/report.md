# core.motion.motions: saturation

Repeated blind reviews of the area `core.motion.motions` (1 file, 919 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D26 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.31. `skulkr ledger report core.motion.motions` rewrites this file from the ledger.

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
|   5 | codex  |        4 |   2 |       20 |  12 |   5 |       31.5 |   11.5 |    32.0% | $0.58 |    $0.10 |     6.2 |
|   6 | codex  |        3 |   1 |       21 |  12 |   5 |       33.0 |   12.0 |    30.3% | $0.45 |    $0.11 |     6.1 |
|   7 | codex  |        3 |   1 |       22 |  11 |   6 |       30.6 |    8.6 |    24.5% | $0.54 |    $0.13 |     3.2 |
|   8 | codex  |        3 |   1 |       23 |  12 |   5 |       35.6 |   12.6 |    26.2% | $0.53 |    $0.15 |     2.9 |
|   9 | codex  |        5 |   1 |       24 |  11 |   6 |       33.0 |    9.0 |    21.0% | $0.52 |    $0.17 |     2.8 |
|  10 | codex  |        4 |   4 |       28 |  15 |   6 |       44.9 |   16.9 |    27.6% | $0.43 |    $0.16 |     3.1 |
|  11 | codex  |        4 |   3 |       31 |  17 |   7 |       49.8 |   18.8 |    29.1% | $0.42 |    $0.16 |     3.6 |
|  12 | codex  |        6 |   2 |       33 |  16 |   9 |       46.0 |   13.0 |    24.2% | $0.57 |    $0.16 |     4.3 |
|  13 | codex  |        8 |   3 |       36 |  16 |  11 |       46.7 |   10.7 |    21.1% | $0.49 |    $0.16 |     3.8 |
|  14 | codex  |        4 |   0 |       36 |  15 |  10 |       46.4 |   10.4 |    18.9% | $0.54 |    $0.18 |     4.1 |
|  15 | codex  |        5 |   1 |       37 |  16 |   9 |       50.3 |   13.3 |    19.2% | $0.34 |    $0.18 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       13 |       16.5 |    3.5 |    13.0% |       – |
| all sources | Chao2     |        15 |       37 |       15.0 |   13.3 |    19.2% |       – |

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
| D10 | Trace plans an unmet tween using a discarded first stretch                                                         | src/values/motion/motions.ts:795 (ahead)         |     1 |     1 | medium   |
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
| D25 | Retiring the last-cued mix loses the clock of a motion still playing elsewhere                                     | src/values/motion/motions.ts:333 (frame)         |    10 |     2 | medium   |
| D26 | Long-lived patches accumulate owner records for mixes that no longer play them                                     | src/values/motion/motions.ts:598 (playOn)        |    10 |     5 | medium   |
| D27 | A tween read applies its first jump before the stretch starts                                                      | src/values/motion/motions.ts:817 (read)          |    10 |     1 | medium   |
| D28 | Patch and handle reads disagree at an easing corner on a reversing voice                                           | src/values/motion/motions.ts:810 (read)          |    10 |     2 | medium   |
| D29 | A GPU-prepared angle tween keeps its wrapped target when reused on a plain numeric channel                         | src/values/motion/motions.ts:391 (firstRun)      |    11 |     5 | medium   |
| D30 | Scheduling a push before cueing can suppress a hue drift's starting velocity                                       | src/values/motion/motions.ts:278 (cuedOn)        |    11 |     3 | medium   |
| D31 | A tween easing can change its mix during a direct motion read                                                      | src/values/motion/motions.ts:798 (read)          |    11 |     4 | medium   |
| D32 | An ordinary projection starts a motion in the live patch                                                           | src/values/motion/motions.ts:370 (slot)          |    12 |     1 | medium   |
| D33 | A historical projection can give a dependent patch a future motion value                                           | src/values/motion/motions.ts:798 (read)          |    12 |     2 | medium   |
| D34 | A run prepared by a duration callback can miss the angle channel's short path                                      | src/values/motion/motions.ts:409 (fresh)         |    13 |     1 | medium   |
| D35 | Released vector runs can permanently block cueing on a different motion space                                      | src/values/motion/motions.ts:238 (checkChannel)  |    13 |     1 | medium   |
| D36 | A cue for different subjects steals the direct read clock                                                          | src/values/motion/motions.ts:333 (frame)         |    13 |     3 | medium   |
| D37 | A history-free mix can discard stretches still needed by a history-enabled mix playing the same patch              | src/values/motion/motions.ts:696 (advance)       |    15 |     1 | medium   |
