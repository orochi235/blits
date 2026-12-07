# apps.playground.widgets.ScoreLanes.TrackLayers: saturation

Repeated blind reviews of the area `apps.playground.widgets.ScoreLanes.TrackLayers` (3 files, 456 lines) at the frozen commit
`f5a0972b86`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (10.0%). The next defect should cost about $0.23. `skulkr scour report apps.playground.widgets.ScoreLanes.TrackLayers` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.14 |    $0.02 |     1.1 |
|   2 | codex  |        7 |   2 |        9 |   4 |   5 |        9.8 |    0.8 |     8.2% | $0.22 |    $0.04 |     3.6 |
|   3 | codex  |        9 |   2 |       11 |   4 |   2 |       13.7 |    2.7 |    11.6% | $0.21 |    $0.05 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       12 |       14.3 |    2.3 |    10.0% |       – |
| all sources | Chao2     |         8 |       12 |        3.0 |    2.3 |    10.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                                                                                                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Gradient thinning can discard the final color sample                                | apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)                                                                                                     |     1 |     3 | medium   |
| D2  | Played translucent track colors are composited twice                                | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)                                                                                        |     1 |     3 | medium   |
| D3  | A lane stretches a recorded track to the current view duration.                     | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:30 (TrackLayers)                                                                                        |     – |     0 | medium   |
| D4  | A large sampled track can cause rendering to fail.                                  | apps/playground/src/widgets/ScoreLanes/track.ts:27 (spread)                                                                                                    |     3 |     1 | low      |
| D5  | Relinking one edge removes the other edge's dependency                              | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:137 (Harness)                                                                                    |     1 |     3 | medium   |
| D6  | Grouping with a former member silently adds unrelated clips                         | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:105 (apply)                                                                                      |     2 |     2 | medium   |
| D7  | Shortening a clip can leave fades longer than its new length                        | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:111 (apply)                                                                                      |     – |     0 | medium   |
| D8  | Groups exposes edit controls that discard every edit                                | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:258 (GroupsHarness)                                                                              |     1 |     3 | medium   |
| D9  | The playhead can leave the visible score through ordinary control changes           | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:147 (Harness)                                                                                    |     1 |     3 | medium   |
| D10 | Leaving a two-clip group strands the remaining clip in an invisible group           | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:106 (apply)                                                                                      |     – |     0 | low      |
| D11 | Scrubbing the score leaves its Controls playhead slider stale                       | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:150 (Harness)                                                                                    |     – |     0 | low      |
| D12 | Weight fills bridge gaps and can cover the wrong part of the lane                   | apps/playground/src/widgets/ScoreLanes/track.ts:67 (area)                                                                                                      |     1 |     2 | low      |
| D13 | Normalizing large finite channel values can create a gap                            | apps/playground/src/widgets/ScoreLanes/track.ts:31 (spread)                                                                                                    |     1 |     1 | low      |
| D14 | Isolated valid channel samples disappear from the curve                             | apps/playground/src/widgets/ScoreLanes/track.ts:50 (curve)                                                                                                     |     2 |     1 | low      |
| D15 | Story scrubbing updates local time without seeking the blits mix.                   | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:149 (Harness)                                                                                    |     3 |     1 | medium   |
| D16 | Scrubbing updates the stories’ local playhead without updating the blits transport. | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:133 (Harness), apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:240 (GroupsHarness) |     – |     0 | medium   |
| D17 | Arrangement dependencies do not move their anchored clips.                          | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:110 (apply)                                                                                      |     – |     0 | medium   |
