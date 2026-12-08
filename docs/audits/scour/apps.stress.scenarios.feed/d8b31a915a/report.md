# apps.stress.scenarios.feed: saturation

Repeated blind reviews of the area `apps.stress.scenarios.feed` (3 files, 338 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.2%). The next defect should cost about $0.12. `skulkr scour report apps.stress.scenarios.feed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.3 |
|   2 | codex  |        6 |   1 |        8 |   3 |   5 |        8.4 |    0.5 |     5.3% | $0.12 |    $0.04 |     1.1 |
|   3 | codex  |        9 |   2 |       10 |   4 |   1 |       12.0 |    2.0 |    15.2% | $0.13 |    $0.04 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       10 |       12.0 |    2.0 |    15.2% |       – |
| all sources | Chao2     |         3 |       10 |        3.0 |    2.0 |    15.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | A large accepted feed size can hang the first step                                                 | apps/stress/src/scenarios/feed/poisson.ts:8 (poisson)    |     1 |     3 | medium   |
| D2  | The browser feed advances on frame count, so playback speed depends on refresh rate                | apps/stress/src/scenarios/feed/scenario.ts:185 (advance) |     1 |     3 | medium   |
| D3  | The feed mix has no seek history for the debug panel                                               | apps/stress/src/scenarios/feed/scenario.ts:53 (feed)     |     1 |     3 | medium   |
| D4  | The CLI can miss broken completion promises for departures drained at the end                      | apps/stress/src/scenarios/feed/scenario.ts:211 (check)   |     1 |     3 | medium   |
| D5  | Departing bars stay opaque through the configured fade                                             | apps/stress/src/scenarios/feed/scenario.ts:27 (ITEM)     |     1 |     2 | medium   |
| D6  | A filtered-out item reappears when it departs                                                      | apps/stress/src/scenarios/feed/scenario.ts:130 (depart)  |     1 |     3 | medium   |
| D7  | The readout retains a departed row for one frame after its voice finishes                          | apps/stress/src/scenarios/feed/scenario.ts:184 (advance) |     1 |     1 | medium   |
| D8  | Dense lists draw overlapping bars even after the springs settle.                                   | apps/stress/src/scenarios/feed/view.ts:19 (draw)         |     2 |     1 | low      |
| D9  | Changing the visible count makes every bar jump without spring interpolation.                      | apps/stress/src/scenarios/feed/view.ts:18 (draw)         |     3 |     1 | medium   |
| D10 | At larger feed sizes, the capacity limit prevents the feed from reaching the requested churn rate. | apps/stress/src/scenarios/feed/scenario.ts:175 (advance) |     3 |     1 | medium   |
