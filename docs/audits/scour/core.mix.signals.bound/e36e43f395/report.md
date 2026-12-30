# core.mix.signals.bound: saturation

Repeated blind reviews of the area `core.mix.signals.bound` (2 files, 499 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.59, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.59. `skulkr ledger report core.mix.signals.bound` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.23 |    $0.03 |     1.6 |
|   2 | codex  |        9 |   5 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.25 |    $0.04 |     2.3 |
|   3 | codex  |        8 |   3 |       15 |  10 |   1 |       30.0 |   15.0 |    37.9% | $0.25 |    $0.05 |     2.4 |
|   4 | codex  |        5 |   5 |       20 |  15 |   1 |       59.4 |   39.4 |    49.5% | $0.40 |    $0.06 |     2.4 |
|   5 | codex  |        5 |   0 |       20 |  11 |   5 |       29.7 |    9.7 |    27.2% | $0.42 |    $0.08 |     2.1 |
|   6 | codex  |        5 |   1 |       21 |  11 |   3 |       37.8 |   16.8 |    26.1% | $0.40 |    $0.09 |     1.8 |
|   7 | codex  |        4 |   1 |       22 |  12 |   3 |       42.6 |   20.6 |    26.4% | $0.41 |    $0.11 |     1.9 |
|   8 | codex  |        6 |   0 |       22 |  10 |   4 |       32.9 |   10.9 |    18.7% | $0.42 |    $0.13 |     4.7 |
|   9 | codex  |        4 |   4 |       26 |  14 |   4 |       47.8 |   21.8 |    25.1% | $0.44 |    $0.12 |     3.0 |
|  10 | codex  |        5 |   4 |       30 |  17 |   5 |       56.0 |   26.0 |    28.0% | $0.42 |    $0.12 |     2.5 |
|  11 | codex  |        4 |   1 |       31 |  16 |   6 |       50.4 |   19.4 |    24.4% | $0.39 |    $0.13 |     2.9 |
|  12 | codex  |        3 |   1 |       32 |  15 |   8 |       44.9 |   12.9 |    21.4% | $0.46 |    $0.14 |     3.3 |
|  13 | codex  |       10 |   6 |       38 |  21 |   4 |       88.9 |   50.9 |    27.5% | $0.63 |    $0.13 |     4.3 |
|  14 | codex  |        5 |   0 |       38 |  19 |   6 |       65.9 |   27.9 |    22.9% | $0.39 |    $0.14 |     3.2 |
|  15 | codex  |        6 |   1 |       39 |  19 |   5 |       72.7 |   33.7 |    21.5% | $0.59 |    $0.16 |     4.4 |
|  16 | codex  |        3 |   3 |       42 |  22 |   5 |       87.4 |   45.4 |    24.3% | $0.46 |    $0.16 |     5.0 |
|  17 | codex  |        2 |   1 |       43 |  22 |   6 |       81.0 |   38.0 |    23.6% | $0.37 |    $0.16 |     3.0 |
|  18 | codex  |        2 |   0 |       43 |  20 |   8 |       66.6 |   23.6 |    20.8% | $0.46 |    $0.17 |     3.3 |
|  19 | codex  |        1 |   0 |       43 |  20 |   7 |       70.1 |   27.1 |    20.7% | $0.39 |    $0.18 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        4 |        4.2 |    0.2 |     5.4% |       – |
| all sources | Chao2     |        19 |       43 |       19.0 |   27.1 |    20.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                           | where                                                                                         | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A negative ball radius admits subjects on the general path but excludes them on lanes                                            | src/engine/mix/signals/bound.ts:286 (inBound)                                                 |     1 |     3 | low      |
| D2  | A finder is called again when the same frame refills its lanes                                                                   | src/engine/mix/signals/bound.ts:328 (runBounded)                                              |     1 |     3 | medium   |
| D3  | A nested probe can overwrite the indices a bounded fill is still visiting                                                        | src/engine/mix/signals/bound.ts:340 (runBounded)                                              |     1 |     3 | medium   |
| D4  | The clipping check uses the previous sample's loop pass                                                                          | src/engine/mix/signals/bound.ts:208 (check)                                                   |     1 |     2 | low      |
| D5  | Watching balls can take exponential time for shared signal dependencies                                                          | src/engine/mix/signals/around.ts:16 (eachBall)                                                |     1 |     1 | low      |
| D6  | An around signal shared across mixes is clipped using the receiving mix's positions                                              | src/engine/mix/signals/bound.ts:99 (confine)                                                  |     1 |     3 | medium   |
| D7  | An overshooting around easing returns weights outside the signal range                                                           | src/engine/mix/signals/around.ts:87 (around)                                                  |     1 |     1 | low      |
| D8  | Finder evaluation on a projection uses and mutates the live frame's cache                                                        | src/engine/mix/signals/bound.ts:292 (inBound)                                                 |     2 |     1 | medium   |
| D9  | An always-general bounded voice retains dropped subject records                                                                  | src/engine/mix/signals/bound.ts:115 (confine)                                                 |     2 |     1 | medium   |
| D10 | A projected drop can leave a subject visible to an around signal                                                                 | src/engine/mix/signals/around.ts:71 (around)                                                  |     2 |     1 | medium   |
| D11 | A NaN ball coordinate invalidates every lane probe                                                                               | src/engine/mix/signals/around.ts:48 (ballsStand)                                              |     2 |     1 | low      |
| D12 | An invalid finder index suppresses a separate clipping warning                                                                   | src/engine/mix/signals/bound.ts:235 (check)                                                   |     2 |     1 | low      |
| D13 | Bound diagnostics call signals on subjects their target excludes                                                                 | src/engine/mix/signals/bound.ts:231 (check)                                                   |     3 |     1 | medium   |
| D14 | A finder can mark an index that has never been handed out                                                                        | src/engine/mix/signals/bound.ts:272 (mark)                                                    |     3 |     1 | low      |
| D15 | Bound diagnostics reinitialize kept state on every access                                                                        | src/engine/mix/signals/bound.ts:222 (check)                                                   |     3 |     1 | low      |
| D16 | The first atRest call can contradict the pose already given by probe                                                             | src/engine/mix/signals/rests.ts:13 (atRest)                                                   |     – |     0 | medium   |
| D17 | A paused mix can stay non-inert after an input change has been sampled                                                           | src/engine/mix/signals/rests.ts:64 (steadyWeight)                                             |     – |     0 | medium   |
| D18 | atRest can replace a probe's answer with a newer lane fill                                                                       | src/engine/mix/signals/rests.ts:15 (atRest)                                                   |     – |     0 | medium   |
| D19 | A frozen voice lets the ticker sleep through a scheduled fade                                                                    | src/engine/mix/signals/rests.ts:77 (still)                                                    |     – |     0 | medium   |
| D20 | A nested atRest call can overwrite an outer subject's partial pose.                                                              | src/engine/mix/signals/rests.ts:25 (atRest)                                                   |     – |     0 | medium   |
| D21 | A laned around signal does not notice when positions change in its source mix                                                    | src/engine/mix/signals/around.ts:19 (eachBall)                                                |     4 |     5 | medium   |
| D22 | A projected frame calls the same finder more than once instead of reusing its answer                                             | src/engine/mix/signals/bound.ts:204 (inBound)                                                 |     4 |     5 | medium   |
| D23 | An around ball that has a find method is treated as a finder once it is cued                                                     | src/engine/mix/signals/bound.ts:101 (confine)                                                 |     4 |     2 | low      |
| D24 | A live probe nested inside a projection reads the projection's spatial indices                                                   | src/engine/mix/signals/around.ts:81 (around)                                                  |     4 |     3 | medium   |
| D25 | With jump-start easing, around does not return the zero its docs promise at the radius                                           | src/engine/mix/signals/around.ts:103 (around)                                                 |     4 |     5 | low      |
| D26 | A bounded lane read that throws leaves stale weights for subjects that have left the bound                                       | src/engine/mix/signals/bound.ts:248 (runBounded)                                              |     6 |     2 | medium   |
| D27 | A projection taken at the current time admits subjects that fall outside the live frame's ball                                   | src/engine/mix/signals/bound.ts:212 (inBound)                                                 |     7 |     2 | medium   |
| D28 | A cached atRest-only result outlives an input change reported in the same frame                                                  | src/engine/mix/signals/rests.ts:34 (restsNow)                                                 |     – |     0 | medium   |
| D29 | A met motion subject can count as landed before its stagger starts                                                               | src/engine/mix/signals/rests.ts:120 (landed)                                                  |     – |     0 | medium   |
| D30 | A pose pulled later in the same frame does not refresh the cached atRest answer, so atRest keeps answering for the previous pose | src/engine/mix/signals/rests.ts:34 (restsNow)                                                 |     – |     0 | medium   |
| D31 | A lane blend reads the same signal again when its value is NaN                                                                   | src/engine/mix/signals/blend.ts:99 (laneRead)                                                 |     – |     0 | medium   |
| D32 | A blend shares patch-private kept state between its members                                                                      | src/engine/mix/signals/blend.ts:119 (shareKept)                                               |     – |     0 | medium   |
| D33 | A blend keeps its last general-path subject alive after drop                                                                     | src/engine/mix/signals/blend.ts:84 (blended)                                                  |     – |     0 | low      |
| D34 | Blend state can restart when the first reader already keeps patch state                                                          | src/engine/mix/signals/blend.ts:117 (shareKept)                                               |     – |     0 | medium   |
| D35 | An input-triggered lane refill reuses an old blend reading                                                                       | src/engine/mix/signals/blend.ts:101 (laneRead)                                                |     – |     0 | medium   |
| D36 | A live blend retains retired alternatives and their subject records.                                                             | src/engine/mix/signals/blend.ts:16 (Blend.members)                                            |     – |     0 | medium   |
| D37 | An unrelated input change advances a blend's stateful selector a second time in the same frame                                   | src/engine/mix/signals/blend.ts:149 (blended)                                                 |     – |     0 | medium   |
| D38 | A blend member that takes over after a seek resumes an obsolete selector state                                                   | src/engine/mix/signals/blend.ts:231 (shareKept)                                               |     – |     0 | medium   |
| D39 | Watching balls can take exponential time for shared signal dependencies                                                          | src/engine/mix/signals/around.ts:16 (eachBall)                                                |     – |     0 | low      |
| D40 | An overshooting around easing returns weights outside the signal range                                                           | src/engine/mix/signals/around.ts:87 (around)                                                  |     – |     0 | low      |
| D41 | A projected drop can leave a subject visible to an around signal                                                                 | src/engine/mix/signals/around.ts:71 (around)                                                  |     – |     0 | medium   |
| D42 | A NaN ball coordinate invalidates every lane probe                                                                               | src/engine/mix/signals/around.ts:48 (ballsStand)                                              |     – |     0 | low      |
| D43 | A laned around signal does not notice when positions change in its source mix                                                    | src/engine/mix/signals/around.ts:19 (eachBall)                                                |     – |     0 | medium   |
| D44 | A live probe nested inside a projection reads the projection's spatial indices                                                   | src/engine/mix/signals/around.ts:81 (around)                                                  |     – |     0 | medium   |
| D45 | With jump-start easing, around does not return the zero its docs promise at the radius                                           | src/engine/mix/signals/around.ts:103 (around)                                                 |     – |     0 | low      |
| D46 | An unrelated input change reruns a laned blend's selector                                                                        | src/engine/mix/signals/blend.ts:148 (revision)                                                |     9 |     3 | medium   |
| D47 | Moving a ball along an unused axis invalidates a blend selector                                                                  | src/engine/mix/signals/around.ts:66 (watchBalls)                                              |     9 |     1 | low      |
| D48 | A finder can admit a newly placed subject using an index returned while vacant                                                   | src/engine/mix/signals/bound.ts:201 (findOnce)                                                |     9 |     1 | medium   |
| D49 | The bound diagnostic reads state-dependent weights with undefined patch state                                                    | src/engine/mix/signals/bound-check.ts:49 (check)                                              |     9 |     5 | medium   |
| D50 | Bound diagnostics give a sampled subject the wrong host                                                                          | src/engine/mix/signals/bound-check.ts:37 (check)                                              |    10 |     1 | low      |
| D51 | An around selector clips the blend member that should play outside the ball                                                      | src/engine/mix/signals/bound.ts:102 (confine)                                                 |    10 |     3 | medium   |
| D52 | A nested general probe can use a different selector reading from the lane fill                                                   | src/engine/mix/signals/blend.ts:206 (blended)                                                 |    10 |     3 | medium   |
| D53 | Shrinking an around ball to a point removes its center weight                                                                    | src/engine/mix/signals/around.ts:143 (around)                                                 |    10 |     4 | low      |
| D54 | The within diagnostic uses zero dt even under reduced motion                                                                     | src/engine/mix/signals/bound-check.ts:37 (check)                                              |    11 |     5 | low      |
| D55 | The cutoff checker skips a placed unit subject                                                                                   | src/engine/mix/signals/bound-check.ts:43 (check)                                              |    12 |     1 | low      |
| D56 | A current-time projection advances a blend selector that was already read                                                        | src/engine/mix/signals/blend.ts:98 (ownBlend)                                                 |    13 |     2 | medium   |
| D57 | Rebuilding a blend member can reset the selector when that member takes over                                                     | src/engine/mix/signals/blend.ts:230 (blended)                                                 |    13 |     1 | medium   |
| D58 | A read-ahead weight can reuse a selector value after its level changes                                                           | src/engine/mix/signals/blend.ts:272 (blendedAhead)                                            |    13 |     1 | low      |
| D59 | A current-time projection asks an already sampled finder again                                                                   | src/engine/mix/signals/bound.ts:129 (copyBound)                                               |    13 |     1 | medium   |
| D60 | A bounded general voice can retain collected subjects' records indefinitely                                                      | src/engine/mix/signals/bound.ts:118 (confine)                                                 |    13 |     1 | medium   |
| D61 | Projecting past the first member's end loses the selector's progress at earlier events                                           | src/engine/mix/signals/blend.ts:230 (blended)                                                 |    13 |     3 | medium   |
| D62 | A retired blend keeps its selector cache alive through a retained handle                                                         | src/engine/mix/signals/blend.ts:106 (unjoin)                                                  |    15 |     1 | low      |
| D63 | A role probe inside a finder calls the same finder again before it answers                                                       | src/engine/mix/signals/bound.ts:137 (copyBound)                                               |    16 |     3 | medium   |
| D64 | A zero-weight lane row can carry an active replacement band out of its bound                                                     | src/engine/mix/signals/bound.ts:343 (runBounded), src/engine/mix/signals/bound.ts:380 (leave) |    16 |     2 | medium   |
| D65 | A probe inside a finder can commit a step at a provisional weight of zero                                                        | src/engine/mix/signals/bound.ts:261 (inBound)                                                 |    16 |     2 | medium   |
| D66 | One ball diagnostic can read seven subjects instead of four                                                                      | src/engine/mix/signals/bound-check.ts:33 (check)                                              |    17 |     1 | low      |
