# apps.stress.scenarios.timeline: saturation

Repeated blind reviews of the area `apps.stress.scenarios.timeline` (4 files, 472 lines) at the frozen commit
`fb06ced6e5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.69). The next defect should cost about $0.42. `skulkr ledger report apps.stress.scenarios.timeline` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.15 |    $0.02 |     1.3 |
|   2 | codex  |       10 |   3 |       12 |   5 |   7 |       12.9 |    0.9 |     6.9% | $0.30 |    $0.04 |     1.8 |
|   3 | codex  |       12 |   2 |       14 |   4 |   4 |       15.3 |    1.3 |     6.7% | $0.18 |    $0.04 |     1.6 |
|   4 | codex  |        4 |   4 |       18 |   8 |   4 |       24.0 |    6.0 |    17.6% | $0.17 |    $0.04 |     0.9 |
|   5 | codex  |        6 |   3 |       21 |   8 |   7 |       24.7 |    3.7 |    13.9% | $0.19 |    $0.05 |     1.0 |
|   6 | codex  |        4 |   0 |       21 |   7 |   5 |       25.1 |    4.1 |    12.4% | $0.19 |    $0.06 |     1.0 |
|   7 | codex  |        4 |   1 |       22 |   8 |   5 |       27.5 |    5.5 |    13.8% | $0.23 |    $0.06 |     1.3 |
|   8 | codex  |        4 |   0 |       22 |   7 |   5 |       26.3 |    4.3 |    11.2% | $0.20 |    $0.07 |     1.1 |
|   9 | codex  |        4 |   4 |       26 |  11 |   5 |       36.8 |   10.8 |    17.6% | $0.29 |    $0.07 |     2.1 |
|  10 | codex  |        2 |   0 |       26 |   9 |   7 |       31.2 |    5.2 |    13.2% | $0.24 |    $0.08 |     1.6 |
|  11 | codex  |        2 |   1 |       27 |  10 |   6 |       34.6 |    7.6 |    14.9% | $0.38 |    $0.09 |     2.8 |
|  12 | codex  |        2 |   0 |       27 |   9 |   7 |       32.3 |    5.3 |    12.7% | $0.24 |    $0.10 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.8 |    0.8 |    12.0% |       – |
| all sources | Chao2     |        12 |       27 |       12.0 |    5.3 |    12.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                                                                                                | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The browser timeline runs at the display's frame rate                                   | apps/stress/src/scenarios/timeline/scenario.ts:54 (step)                                                             |     1 |     3 | medium   |
| D2  | The playhead reports zero when the reel has moved before zero                           | apps/stress/src/scenarios/timeline/build.ts:153 (playhead)                                                           |     1 |     2 | medium   |
| D3  | The checkpoint comparator accepts infinity in place of finite output                    | apps/stress/src/scenarios/timeline/scenario.ts:21 (same)                                                             |     1 |     3 | medium   |
| D4  | Reference playback changes its cadence at every checkpoint                              | apps/stress/src/scenarios/timeline/scenario.ts:78 (check)                                                            |     1 |     2 | medium   |
| D5  | Playback continues advancing during a whole-mix scrub                                   | apps/stress/src/scenarios/timeline/script.ts:121 (act)                                                               |     1 |     3 | medium   |
| D6  | A new shuttle command can leave a reversal ramp running                                 | apps/stress/src/scenarios/timeline/script.ts:73 (direction), apps/stress/src/scenarios/timeline/script.ts:98 (apply) |     1 |     3 | medium   |
| D7  | Legal history eviction is reported as a seek failure after rewinding                    | apps/stress/src/scenarios/timeline/script.ts:47 (seek)                                                               |     1 |     3 | medium   |
| D8  | A large clip count can throw while drawing                                              | apps/stress/src/scenarios/timeline/view.ts:15 (draw)                                                                 |     1 |     3 | low      |
| D9  | Clip bars paint over neighboring clip rows at the default size                          | apps/stress/src/scenarios/timeline/view.ts:25 (draw)                                                                 |     1 |     2 | medium   |
| D10 | Increasing stress size to 3 can eliminate all active clips                              | apps/stress/src/scenarios/timeline/build.ts:103 (build)                                                              |     2 |     1 | high     |
| D11 | Clip motion can disappear beyond the left edge                                          | apps/stress/src/scenarios/timeline/view.ts:25 (draw)                                                                 |     2 |     2 | medium   |
| D12 | Timeline playback keeps editing after the window loses focus                            | apps/stress/src/scenarios/timeline/scenario.ts:52 (step)                                                             |     2 |     1 | low      |
| D13 | The playhead marker can lag behind a mix seek.                                          | apps/stress/src/scenarios/timeline/scenario.ts:145 (timeline draw callback)                                          |     3 |     1 | medium   |
| D14 | The frozen tracer conflates preroll with the exact first frame.                         | apps/stress/src/scenarios/timeline/build.ts:88 (build)                                                               |     3 |     1 | medium   |
| D15 | Checkpoint sampling charges pose reads to step and warms the measured read              | apps/stress/src/scenarios/timeline/scenario.ts:45 (sample)                                                           |     4 |     2 | medium   |
| D16 | The frame-rate check also changes the read API, so it does not compare frame rate alone | apps/stress/src/scenarios/timeline/build.ts:138 (readAt)                                                             |     4 |     5 | medium   |
| D17 | Checkpoints exclude returns to the reel head                                            | apps/stress/src/scenarios/timeline/scenario.ts:41 (sample)                                                           |     4 |     4 | medium   |
| D18 | Backward scrubs can stall short of the retained history boundary                        | apps/stress/src/scenarios/timeline/script.ts:41 (seek)                                                               |     4 |     5 | medium   |
| D19 | Rechecking the same run inflates the checkpoint statistics                              | apps/stress/src/scenarios/timeline/scenario.ts:67 (check)                                                            |     5 |     1 | low      |
| D20 | Shuttle ramps apply the requested duration on two different clocks                      | apps/stress/src/scenarios/timeline/script.ts:93 (apply)                                                              |     5 |     3 | medium   |
| D21 | The exact-time reader documents reel time but accepts mix time                          | apps/stress/src/scenarios/timeline/build.ts:137 (readAt)                                                             |     5 |     1 | low      |
| D22 | A canceled ramp counts as a reversal before the reel turns                              | apps/stress/src/scenarios/timeline/script.ts:72 (direction)                                                          |     7 |     1 | low      |
| D23 | The frame-rate comparison can miss disagreement between two reference runs              | apps/stress/src/scenarios/timeline/scenario.ts:95 (check)                                                            |     9 |     1 | low      |
| D24 | A failing reference setup skips teardown of the mixes already opened                    | apps/stress/src/scenarios/timeline/scenario.ts:75 (check)                                                            |     9 |     2 | low      |
| D25 | A negative clip coordinate shifts unrelated clips horizontally                          | apps/stress/src/scenarios/timeline/view.ts:19 (draw)                                                                 |     9 |     1 | low      |
| D26 | An in-progress scrub can branch the recorded timeline at a reel boundary                | apps/stress/src/scenarios/timeline/script.ts:111 (act)                                                               |     9 |     4 | medium   |
| D27 | A debugger seek can be counted as a new reversal                                        | apps/stress/src/scenarios/timeline/script.ts:129 (played)                                                            |    11 |     2 | low      |
