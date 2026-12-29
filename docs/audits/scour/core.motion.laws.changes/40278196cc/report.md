# core.motion.laws.changes: saturation

Repeated blind reviews of the area `core.motion.laws.changes` (3 files, 610 lines) at the frozen commit
`40278196cc`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D40 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.54. `skulkr ledger report core.motion.laws.changes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.20 |    $0.04 |     1.6 |
|   2 | codex  |        6 |   1 |        6 |   1 |   5 |        6.0 |    0.1 |     0.8% | $0.25 |    $0.08 |     2.0 |
|   3 | codex  |        3 |   0 |        6 |   1 |   2 |        6.2 |    0.2 |     2.4% | $0.21 |    $0.11 |     1.6 |
|   4 | codex  |        4 |   4 |       10 |   5 |   2 |       14.7 |    4.7 |    21.9% | $0.53 |    $0.12 |     2.8 |
|   5 | codex  |        6 |   4 |       14 |   7 |   4 |       18.9 |    4.9 |    22.7% | $0.65 |    $0.13 |     3.4 |
|   6 | codex  |        4 |   1 |       15 |   8 |   2 |       28.3 |   13.3 |    26.0% | $0.41 |    $0.15 |     2.0 |
|   7 | codex  |        5 |   0 |       15 |   4 |   6 |       16.1 |    1.1 |     8.1% | $0.50 |    $0.18 |     3.2 |
|   8 | codex  |        4 |   3 |       18 |   7 |   6 |       21.6 |    3.6 |    15.2% | $0.54 |    $0.18 |     3.7 |
|   9 | codex  |        3 |   1 |       19 |   7 |   7 |       22.1 |    3.1 |    14.0% | $0.36 |    $0.19 |     2.2 |
|  10 | codex  |        3 |   2 |       21 |   9 |   7 |       26.2 |    5.2 |    17.8% | $0.32 |    $0.19 |     2.2 |
|  11 | codex  |        4 |   4 |       25 |  13 |   7 |       36.0 |   11.0 |    25.0% | $0.37 |    $0.17 |     3.1 |
|  12 | codex  |        4 |   2 |       27 |  13 |   9 |       35.6 |    8.6 |    22.6% | $0.45 |    $0.18 |     4.0 |
|  13 | codex  |        6 |   2 |       29 |  12 |  11 |       35.0 |    6.0 |    18.3% | $0.44 |    $0.18 |     3.6 |
|  14 | codex  |        4 |   1 |       30 |  12 |  10 |       36.7 |    6.7 |    17.4% | $0.39 |    $0.19 |     3.1 |
|  15 | codex  |        5 |   0 |       30 |  11 |   8 |       37.1 |    7.1 |    15.1% | $0.39 |    $0.20 |     4.0 |
|  16 | codex  |        3 |   0 |       30 |  11 |   8 |       37.1 |    7.1 |    14.5% | $0.34 |    $0.21 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       11 |       15.2 |    4.2 |    17.8% |       – |
| all sources | Chao2     |        16 |       30 |       16.0 |    7.1 |    14.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Rewind keeps a backdated change made after the rewind frame                                                 | src/values/motion/laws/changes.ts:157 (cut)           |     – |     0 | medium   |
| D2  | A pending change before voice time zero is invisible to read                                                | src/values/motion/laws/changes.ts:94 (peek)           |     – |     0 | medium   |
| D3  | Projection uses mix time as the voice timestamp of an untimed change                                        | src/values/motion/laws/changes.ts:87 (peek)           |     – |     0 | medium   |
| D4  | Projection can skip an explicit change that falls before a retimed sleeping change                          | src/values/motion/laws/changes.ts:84 (peek)           |     – |     0 | medium   |
| D5  | An invalid motion change can revive a faded-out subject                                                     | src/values/motion/laws/changes.ts:17 (change)         |     – |     0 | medium   |
| D6  | A failed stretch release leaves an empty queue marked pending                                               | src/values/motion/laws/changes.ts:254 (commit)        |     – |     0 | medium   |
| D7  | Nested easing evaluation can discard the outer retarget's landing position                                  | src/values/motion/laws/changes.ts:208 (appliedLatest) |     – |     0 | low      |
| D8  | A NaN change time disagrees between probe and read and poisons the run                                      | src/values/motion/laws/changes.ts:253 (commit)        |     – |     0 | low      |
| D9  | A tape change makes projection discard an untimed change already waiting for the subject                    | src/values/motion/laws/changes.ts:109 (dueTo)         |     – |     0 | medium   |
| D10 | Reflecting glide releases can compute the destination and edges from different bounds.                      | src/values/motion/laws/changes.ts:229 (released)      |     – |     0 | low      |
| D11 | Inserting a change late leaves later stretches based on the superseded motion.                              | src/values/motion/laws/changes.ts:290 (insert)        |     – |     0 | medium   |
| D12 | A failed backdated release leaves a partially rebuilt run                                                   | src/values/motion/laws/changes.ts:325 (commit)        |     1 |     3 | medium   |
| D13 | A change before voice time zero is replaced by the original stretch at zero                                 | src/values/motion/laws/changes.ts:355 (insert)        |     1 |     2 | medium   |
| D14 | A sleeping change and an explicit change at its wake run in opposite orders in preview and live             | src/values/motion/laws/chain.ts:51 (dueBy)            |     1 |     5 | medium   |
| D15 | A first-read change compares the mix clock with the subject's voice clock                                   | src/values/motion/laws/chain.ts:48 (dueBy)            |     1 |     3 | medium   |
| D16 | A release callback can cause commit to discard a different queued change                                    | src/values/motion/laws/changes.ts:325 (commit)        |     1 |     5 | medium   |
| D17 | A backdated change can permanently alter a stretch that must survive a rewind.                              | src/values/motion/laws/changes.ts:358 (insert)        |     2 |     2 | medium   |
| D18 | Repeated backdated edits keep expired stretch versions forever, so memory grows without bound               | src/values/motion/laws/chain.ts:27 (insertStretch)    |     4 |     4 | medium   |
| D19 | A second edit before start can begin from the position of a later set instead of the earlier one            | src/values/motion/laws/chain.ts:39 (playingIn)        |     4 |     2 | medium   |
| D20 | A release callback can push an unstamped change that commit's timed loop then processes as if it had a time | src/values/motion/laws/changes.ts:319 (commit)        |     4 |     2 | medium   |
| D21 | A motion change notifies listeners before the change is in the pending queue, so they read stale state      | src/values/motion/laws/changes.ts:57 (change)         |     4 |     3 | medium   |
| D22 | A backdated set takes its starting target from a change that happens later than the set                     | src/values/motion/laws/chain.ts:16 (insertStretch)    |     5 |     2 | medium   |
| D23 | Rewinding a queued change releases retained tweens that have nothing to do with it a second time            | src/values/motion/laws/changes.ts:209 (cut)           |     5 |     1 | medium   |
| D24 | A probe made before the wake time starts a sleeping retarget on a new subject too early                     | src/values/motion/laws/changes.ts:72 (change)         |     5 |     1 | medium   |
| D25 | When the voice seeks back to a point between two sleeping sets, projection runs them in reverse order       | src/values/motion/laws/chain.ts:67 (dueBy)            |     5 |     2 | medium   |
| D26 | An explicit motion read makes a first-read change due before the point where the live run would release it  | src/values/motion/laws/chain.ts:63 (dueBy)            |     6 |     1 | medium   |
| D27 | An ink member disables motion spaces for its entire vector                                                  | src/values/motion/laws/spaces.ts:111 (spaceOf)        |     – |     0 | medium   |
| D28 | A cached nested vector space can drop its contribution to length settling when the space is copied          | src/values/motion/laws/spaces.ts:132 (spaceOf)        |     – |     0 | low      |
| D29 | Standalone drifts keep slow axes that cued drifts stop at release                                           | src/values/motion/laws/solve.ts:56 (solveSpring)      |     – |     0 | medium   |
| D30 | A solved spring can start moving after reporting that it landed                                             | src/values/motion/laws/solve.ts:65 (solveSpring)      |     – |     0 | medium   |
| D31 | A strongly overdamped spring can get a zero decay rate                                                      | src/values/motion/laws/laws.ts:47 (springLaw)         |     – |     0 | low      |
| D32 | Computing the damping ratio can turn a critically damped spring into an undamped one                        | src/values/motion/laws/laws.ts:40 (springLaw)         |     – |     0 | low      |
| D33 | A rounded sample can put the reported coast landing bound after the actual landing.                         | src/values/motion/laws/solve.ts:73 (landsIn)          |     – |     0 | low      |
| D34 | The pure spring sampler can skip the first settling window of a damped spring                               | src/values/motion/laws/solve.ts:190 (landing)         |     8 |     2 | medium   |
| D35 | A duration callback can make a live change discard a stretch still needed by history                        | src/values/motion/laws/changes.ts:363 (commit)        |     8 |     1 | medium   |
| D36 | Seeking back before a sleeping write woke can leave its set visible                                         | src/values/motion/laws/changes.ts:229 (cut)           |     8 |     1 | medium   |
| D37 | Replaying a retarget can lose the tween duration used on the original frame                                 | src/values/motion/laws/changes.ts:326 (released)      |     9 |     1 | medium   |
| D38 | Reading a patch from its own duration callback can recurse until the stack overflows                        | src/values/motion/laws/changes.ts:156 (peekStretch)   |    10 |     1 | medium   |
| D39 | A nested sample during commit can leave a retarget starting from the wrong stretch                          | src/values/motion/laws/changes.ts:396 (commit)        |    10 |     1 | medium   |
| D40 | A sleeping write loses its pre-stagger time when recorded                                                   | src/values/motion/laws/changes.ts:94 (change)         |    11 |     5 | medium   |
| D41 | A later same-time set can lose to an earlier wake on another clock                                          | src/values/motion/laws/chain.ts:58 (wakeOrder)        |    11 |     4 | medium   |
| D42 | A backdated release callback can read a later committed stretch instead of its predecessor                  | src/values/motion/laws/changes.ts:143 (peekStretch)   |    11 |     3 | medium   |
| D43 | Repeated corrections of a current stretch keep every version in RAM with a history store                    | src/values/motion/laws/chain.ts:30 (insertStretch)    |    11 |     1 | low      |
| D44 | Nested reads can apply changes beyond the release whose callback is running                                 | src/values/motion/laws/chain.ts:120 (land)            |    12 |     1 | medium   |
| D45 | Seeking one mix can undo a subject release on a separate mix                                                | src/values/motion/laws/changes.ts:200 (rewind)        |    12 |     3 | medium   |
| D46 | Rewinding one clock leaves its removed edit baked into another clock's tween                                | src/values/motion/laws/changes.ts:235 (cut)           |    13 |     4 | medium   |
| D47 | Setting a moving packed ordered color to the channel rest drops its velocity                                | src/values/motion/laws/changes.ts:359 (released)      |    13 |     1 | medium   |
| D48 | A retry reuses callback answers from a discarded release                                                    | src/values/motion/laws/changes.ts:371 (released)      |    14 |     2 | medium   |
