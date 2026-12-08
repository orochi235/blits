# apps.stress.scenarios.timeline: saturation

Repeated blind reviews of the area `apps.stress.scenarios.timeline` (4 files, 472 lines) at the frozen commit
`fb06ced6e5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (6.7%). The next defect should cost about $0.28. `skulkr scour report apps.stress.scenarios.timeline` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.15 |    $0.02 |     1.3 |
|   2 | codex  |       10 |   3 |       12 |   5 |   7 |       12.9 |    0.9 |     6.9% | $0.30 |    $0.04 |     1.8 |
|   3 | codex  |       12 |   2 |       14 |   4 |   4 |       15.3 |    1.3 |     6.7% | $0.18 |    $0.04 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       14 |       15.3 |    1.3 |     6.7% |       – |
| all sources | Chao2     |         3 |       14 |        3.0 |    1.3 |     6.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                               | where                                                                                                                | first | codex | severity |
|-----|----------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The browser timeline runs at the display's frame rate                | apps/stress/src/scenarios/timeline/scenario.ts:54 (step)                                                             |     1 |     3 | medium   |
| D2  | The playhead reports zero when the reel has moved before zero        | apps/stress/src/scenarios/timeline/build.ts:153 (playhead)                                                           |     1 |     2 | medium   |
| D3  | The checkpoint comparator accepts infinity in place of finite output | apps/stress/src/scenarios/timeline/scenario.ts:21 (same)                                                             |     1 |     3 | medium   |
| D4  | Reference playback changes its cadence at every checkpoint           | apps/stress/src/scenarios/timeline/scenario.ts:78 (check)                                                            |     1 |     2 | medium   |
| D5  | Playback continues advancing during a whole-mix scrub                | apps/stress/src/scenarios/timeline/script.ts:121 (act)                                                               |     1 |     3 | medium   |
| D6  | A new shuttle command can leave a reversal ramp running              | apps/stress/src/scenarios/timeline/script.ts:73 (direction), apps/stress/src/scenarios/timeline/script.ts:98 (apply) |     1 |     3 | medium   |
| D7  | Legal history eviction is reported as a seek failure after rewinding | apps/stress/src/scenarios/timeline/script.ts:47 (seek)                                                               |     1 |     3 | medium   |
| D8  | A large clip count can throw while drawing                           | apps/stress/src/scenarios/timeline/view.ts:15 (draw)                                                                 |     1 |     3 | low      |
| D9  | Clip bars paint over neighboring clip rows at the default size       | apps/stress/src/scenarios/timeline/view.ts:25 (draw)                                                                 |     1 |     2 | medium   |
| D10 | Increasing stress size to 3 can eliminate all active clips           | apps/stress/src/scenarios/timeline/build.ts:103 (build)                                                              |     2 |     1 | high     |
| D11 | Clip motion can disappear beyond the left edge                       | apps/stress/src/scenarios/timeline/view.ts:25 (draw)                                                                 |     2 |     2 | medium   |
| D12 | Timeline playback keeps editing after the window loses focus         | apps/stress/src/scenarios/timeline/scenario.ts:52 (step)                                                             |     2 |     1 | low      |
| D13 | The playhead marker can lag behind a mix seek.                       | apps/stress/src/scenarios/timeline/scenario.ts:145 (timeline draw callback)                                          |     3 |     1 | medium   |
| D14 | The frozen tracer conflates preroll with the exact first frame.      | apps/stress/src/scenarios/timeline/build.ts:88 (build)                                                               |     3 |     1 | medium   |
