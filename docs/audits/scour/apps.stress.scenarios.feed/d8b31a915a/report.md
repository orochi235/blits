# apps.stress.scenarios.feed: saturation

Repeated blind reviews of the area `apps.stress.scenarios.feed` (3 files, 338 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.24. `skulkr ledger report apps.stress.scenarios.feed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.3 |
|   2 | codex  |        6 |   1 |        8 |   3 |   5 |        8.4 |    0.5 |     5.3% | $0.12 |    $0.04 |     1.1 |
|   3 | codex  |        9 |   2 |       10 |   4 |   1 |       12.0 |    2.0 |    15.2% | $0.13 |    $0.04 |     1.4 |
|   4 | codex  |        3 |   3 |       12 |   6 |   1 |       17.6 |    5.6 |    23.5% | $0.35 |    $0.06 |     1.5 |
|   5 | codex  |        4 |   2 |       14 |   7 |   2 |       23.8 |    9.8 |    23.6% | $0.30 |    $0.08 |     1.5 |
|   6 | codex  |        6 |   1 |       15 |   6 |   3 |       20.0 |    5.0 |    16.7% | $0.40 |    $0.10 |     2.1 |
|   7 | codex  |        4 |   3 |       18 |   9 |   3 |       29.6 |   11.6 |    24.5% | $0.23 |    $0.09 |     1.4 |
|   8 | codex  |        4 |   3 |       21 |  11 |   4 |       34.2 |   13.2 |    26.9% | $0.21 |    $0.09 |     1.5 |
|   9 | codex  |        2 |   0 |       21 |  10 |   4 |       32.1 |   11.1 |    23.3% | $0.27 |    $0.10 |     2.0 |
|  10 | codex  |        2 |   2 |       23 |  12 |   4 |       39.2 |   16.2 |    27.2% | $0.22 |    $0.10 |     1.5 |
|  11 | codex  |        1 |   0 |       23 |  11 |   5 |       34.0 |   11.0 |    24.0% | $0.21 |    $0.11 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       13.0 |    5.0 |    34.7% |       – |
| all sources | Chao2     |        11 |       23 |       11.0 |   11.0 |    24.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                | where                                                    | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | A large accepted feed size can hang the first step                                                                    | apps/stress/src/scenarios/feed/poisson.ts:8 (poisson)    |     1 |     3 | medium   |
| D2  | The browser feed advances on frame count, so playback speed depends on refresh rate                                   | apps/stress/src/scenarios/feed/scenario.ts:185 (advance) |     1 |     3 | medium   |
| D3  | The feed mix has no seek history for the debug panel                                                                  | apps/stress/src/scenarios/feed/scenario.ts:53 (feed)     |     1 |     3 | medium   |
| D4  | The CLI can miss broken completion promises for departures drained at the end                                         | apps/stress/src/scenarios/feed/scenario.ts:211 (check)   |     1 |     3 | medium   |
| D5  | Departing bars stay opaque through the configured fade                                                                | apps/stress/src/scenarios/feed/scenario.ts:27 (ITEM)     |     1 |     2 | medium   |
| D6  | A filtered-out item reappears when it departs                                                                         | apps/stress/src/scenarios/feed/scenario.ts:130 (depart)  |     1 |     3 | medium   |
| D7  | The readout retains a departed row for one frame after its voice finishes                                             | apps/stress/src/scenarios/feed/scenario.ts:184 (advance) |     1 |     1 | medium   |
| D8  | Dense lists draw overlapping bars even after the springs settle.                                                      | apps/stress/src/scenarios/feed/view.ts:19 (draw)         |     2 |     1 | low      |
| D9  | Changing the visible count makes every bar jump without spring interpolation.                                         | apps/stress/src/scenarios/feed/view.ts:18 (draw)         |     3 |     1 | medium   |
| D10 | At larger feed sizes, the capacity limit prevents the feed from reaching the requested churn rate.                    | apps/stress/src/scenarios/feed/scenario.ts:175 (advance) |     3 |     1 | medium   |
| D11 | A departing bar's row differs depending on whether the feed was read before it departed                               | apps/stress/src/scenarios/feed/scenario.ts:142 (depart)  |     4 |     3 | medium   |
| D12 | Seeking the feed in the debug panel restores the voices but not the displayed feed, so the bars and the list disagree | apps/stress/src/scenarios/feed/scenario.ts:64 (feed)     |     4 |     4 | medium   |
| D13 | At higher workloads the dropped-subject check skips most departures, so dropped subjects go undetected                | apps/stress/src/scenarios/feed/scenario.ts:183 (release) |     4 |     1 | medium   |
| D14 | A scaled-down default run can omit the entire departure workload                                                      | apps/stress/src/scenarios/feed/scenario.ts:193 (advance) |     5 |     2 | medium   |
| D15 | The departure controller targets the population counted before departures rather than after                           | apps/stress/src/scenarios/feed/scenario.ts:195 (advance) |     5 |     2 | medium   |
| D16 | The completion check accepts a completion promise that resolves before its voice has actually left                    | apps/stress/src/scenarios/feed/scenario.ts:147 (hook)    |     6 |     1 | low      |
| D17 | The drop-verification queue grows without bound over the run when the optional hook that drains it is skipped         | apps/stress/src/scenarios/feed/scenario.ts:191 (release) |     7 |     3 | medium   |
| D18 | The canvas scales rows to storage capacity instead of the occupied feed rows                                          | apps/stress/src/scenarios/feed/view.ts:20 (draw)         |     7 |     2 | medium   |
| D19 | High churn sends newly arriving bars into their exit before they have appeared                                        | apps/stress/src/scenarios/feed/scenario.ts:200 (advance) |     7 |     1 | medium   |
| D20 | A stalled replacement completion promise can pass the final check                                                     | apps/stress/src/scenarios/feed/scenario.ts:182 (release) |     8 |     1 | medium   |
| D21 | The early-completion check can miss a completion across synchronous steps                                             | apps/stress/src/scenarios/feed/scenario.ts:151 (hook)    |     8 |     1 | low      |
| D22 | Duplicate completions are reported at the end of the grace drain                                                      | apps/stress/src/scenarios/feed/scenario.ts:286 (check)   |     8 |     1 | low      |
| D23 | Branching after a debug seek can strand restored entrance voices                                                      | apps/stress/src/scenarios/feed/scenario.ts:175 (release) |    10 |     2 | medium   |
| D24 | Small feed sizes can discard ordinary arrival bursts while the list is below target                                   | apps/stress/src/scenarios/feed/scenario.ts:200 (advance) |    10 |     1 | low      |
