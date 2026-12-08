# apps.playground.widgets.ScoreLanes.ClipLane: saturation

Repeated blind reviews of the area `apps.playground.widgets.ScoreLanes.ClipLane` (5 files, 703 lines) at the frozen commit
`5fd0d7d5d0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.06. `skulkr scour report apps.playground.widgets.ScoreLanes.ClipLane` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.19 |    $0.01 |     2.1 |
|   2 | codex  |        8 |   4 |       18 |  14 |   4 |       30.3 |   12.3 |    40.5% | $0.23 |    $0.02 |     2.2 |
|   3 | codex  |        7 |   4 |       22 |  15 |   6 |       34.5 |   12.5 |    35.7% | $0.18 |    $0.03 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       30 |       45.8 |   15.8 |    32.1% |       – |
| all sources | Chao2     |         8 |       30 |        3.0 |   15.8 |    32.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                                                                                                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Fade sliders announce a maximum below their current value                                 | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)                                                                                             |     – |     0 | medium   |
| D2  | The passes slider can report a value below its minimum or no numeric value                | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:244 (ClipLane)                                                                                             |     – |     0 | medium   |
| D3  | A clip starting after the visible range still puts an end handle on the viewport edge     | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)                                                                                             |     – |     0 | medium   |
| D4  | The fade-out handle covers the fade-in handle when the fades meet                         | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:217 (ClipLane)                                                                                             |     – |     0 | medium   |
| D5  | Clicking the end-loop button does not end the loop                                        | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:264 (ClipLane)                                                                                             |     – |     0 | medium   |
| D6  | The pass handle intercepts interaction with the zero-length fade-out handle.              | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:235 (ClipLane)                                                                                             |     – |     0 | medium   |
| D7  | A skipped clip still displays its solo channel trace                                      | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:117 (ClipLane)                                                                                             |     – |     0 | medium   |
| D8  | The loop-end slider appears active even when the loop end cannot be edited.               | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)                                                                                             |     – |     0 | low      |
| D9  | Relinking one edge removes the other edge's dependency                                    | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:137 (Harness)                                                                                    |     – |     0 | medium   |
| D10 | Grouping with a former member silently adds unrelated clips                               | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:105 (apply)                                                                                      |     – |     0 | medium   |
| D11 | Shortening a clip can leave fades longer than its new length                              | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:111 (apply)                                                                                      |     – |     0 | medium   |
| D12 | Groups exposes edit controls that discard every edit                                      | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:258 (GroupsHarness)                                                                              |     – |     0 | medium   |
| D13 | The playhead can leave the visible score through ordinary control changes                 | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:147 (Harness)                                                                                    |     – |     0 | medium   |
| D14 | Leaving a two-clip group strands the remaining clip in an invisible group                 | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:106 (apply)                                                                                      |     – |     0 | low      |
| D15 | Scrubbing the score leaves its Controls playhead slider stale                             | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:150 (Harness)                                                                                    |     – |     0 | low      |
| D16 | Story scrubbing updates local time without seeking the blits mix.                         | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:149 (Harness)                                                                                    |     1 |     2 | medium   |
| D17 | Scrubbing updates the stories’ local playhead without updating the blits transport.       | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:133 (Harness), apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:240 (GroupsHarness) |     1 |     2 | medium   |
| D18 | Arrangement dependencies do not move their anchored clips.                                | apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:110 (apply)                                                                                      |     – |     0 | medium   |
| D19 | Clips outside the time viewport lose their keyboard selection target                      | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:150 (ClipLane)                                                                                             |     1 |     2 | medium   |
| D20 | The selected clip's menu can render entirely outside the SVG                              | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:162 (ClipLane)                                                                                             |     1 |     1 | medium   |
| D21 | Post-hatch can cover the score before time zero                                           | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:202 (ClipLane)                                                                                             |     1 |     1 | low      |
| D22 | Pass sliders omit Home and End keyboard controls                                          | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:76 (ClipHandles)                                                                                        |     1 |     1 | medium   |
| D23 | Bounded fade sliders omit Home and End keyboard controls                                  | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:50 (ClipHandles)                                                                                        |     1 |     1 | medium   |
| D24 | An unsnappable open loop loses its continuation arrow                                     | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:101 (ClipHandles)                                                                                       |     1 |     1 | low      |
| D25 | The skipped clip in Groups still accepts loop and fade edits                              | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:213 (ClipLane)                                                                                             |     1 |     2 | medium   |
| D26 | Ending an open loop from the keyboard drops focus                                         | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:79 (ClipHandles)                                                                                        |     1 |     2 | medium   |
| D27 | The committed story edit shows a different fade from its drag preview                     | apps/playground/src/widgets/ScoreLanes/story-edits.ts:42 (editClips)                                                                                           |     1 |     2 | medium   |
| D28 | The open-loop arrow intercepts interaction with the fade-in handle near the viewport edge | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:79 (ClipHandles)                                                                                        |     1 |     1 | low      |
| D29 | Selecting No hatch can restore a hatch from the owning group                              | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:38 (menuItems)                                                                                             |     1 |     1 | medium   |
| D30 | Negative-time fade-in handles enter the label column                                      | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:25 (ClipHandles)                                                                                        |     1 |     3 | medium   |
| D31 | Dragging the right edge of a clipped loop to the right can shorten it.                    | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:59 (ClipHandles)                                                                                        |     2 |     1 | medium   |
| D32 | Extending a fade past the score boundary removes the control needed to shorten it.        | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:23 (ClipHandles)                                                                                        |     2 |     1 | medium   |
| D33 | The fade-out handle misses the documented slope corner.                                   | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:80 (ClipHandles)                                                                                        |     2 |     1 | medium   |
| D34 | The fade-out circle covers the pass handle at the minimum lane height.                    | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:80 (ClipHandles)                                                                                        |     2 |     1 | medium   |
| D35 | The fade-in handle covers most of the pass handle's pointer target.                       | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:26 (ClipHandles)                                                                                        |     3 |     1 | medium   |
| D36 | Clips outside the visible score leave invisible buttons in the tab order.                 | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:148 (ClipLane)                                                                                             |     3 |     1 | medium   |
| D37 | A group-cut clip can display its fade-in handle beyond the end of its body.               | apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:24 (ClipHandles)                                                                                        |     3 |     1 | medium   |
| D38 | The Arrangement story accepts circular wait dependencies.                                 | apps/playground/src/widgets/ScoreLanes/story-edits.ts:7 (editLink)                                                                                             |     3 |     1 | medium   |
