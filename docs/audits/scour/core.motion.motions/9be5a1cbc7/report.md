# core.motion.motions: saturation

Repeated blind reviews of the area `core.motion.motions` (1 file, 919 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.15. `skulkr scour report core.motion.motions` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.34 |    $0.03 |     2.6 |
|   2 | codex  |        6 |   3 |       13 |  10 |   3 |       21.3 |    8.3 |    39.1% | $0.27 |    $0.05 |     1.8 |
|   3 | codex  |        9 |   2 |       15 |   8 |   4 |       20.3 |    5.3 |    21.3% | $0.28 |    $0.06 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       20.3 |    5.3 |    21.3% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    5.3 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                       | where                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------|---------------------------------------------|------:|------:|----------|
| D1  | Landed status survives playback back into a moving stretch                   | src/values/motion/motions.ts:534 (landed)   |     1 |     2 | medium   |
| D2  | An easing that touches its endpoint early leaves landed status stuck true    | src/values/motion/motions.ts:543 (landed)   |     1 |     3 | medium   |
| D3  | Cueing an angle does not shorten the path of an existing stretch             | src/values/motion/motions.ts:207 (cuedOn)   |     1 |     3 | medium   |
| D4  | Landed checks ignore an older stretch that is playing after a seek           | src/values/motion/motions.ts:540 (landed)   |     1 |     2 | medium   |
| D5  | An undamped subject can hide a pending change from landsIn                   | src/values/motion/motions.ts:589 (landsIn)  |     1 |     1 | low      |
| D6  | A fresh stretch can reuse replacement velocity after the subject is released | src/values/motion/motions.ts:309 (withLent) |     1 |     1 | medium   |
| D7  | A nested wider read can make an outer read return the nested value           | src/values/motion/motions.ts:645 (read)     |     1 |     2 | low      |
| D8  | A nested read can turn off the outer tween's velocity calculation            | src/values/motion/motions.ts:655 (read)     |     1 |     3 | low      |
| D9  | A failed first stretch can set the axis count permanently                    | src/values/motion/motions.ts:281 (fresh)    |     1 |     1 | low      |
| D10 | Trace plans an unmet tween using a discarded first stretch                   | src/values/motion/motions.ts:795 (ahead)    |     1 |     1 | low      |
| D11 | Replacement velocity keeps a dropped object subject strongly reachable.      | src/values/motion/motions.ts:303 (lend)     |     2 |     2 | medium   |
| D12 | A nested duration callback can change another subject's stored value kind.   | src/values/motion/motions.ts:255 (slot)     |     2 |     1 | low      |
| D13 | A rejected cue can change how a running patch aims its next stretch.         | src/values/motion/motions.ts:207 (cuedOn)   |     2 |     1 | medium   |
| D14 | A change for a subject outside the voice keeps the handle from landing.      | src/values/motion/motions.ts:535 (landed)   |     3 |     1 | medium   |
| D15 | landsIn overestimates the wait for a step-start tween.                       | src/values/motion/motions.ts:571 (landsIn)  |     3 |     1 | medium   |
