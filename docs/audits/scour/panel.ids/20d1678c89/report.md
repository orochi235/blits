# panel.ids: saturation

Repeated blind reviews of the area `panel.ids` (5 files, 460 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D27 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr scour report panel.ids` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.23 |    $0.06 |     1.4 |
|   2 | codex  |        7 |   4 |        8 |   5 |   3 |       10.1 |    2.1 |    20.7% | $0.26 |    $0.06 |     1.6 |
|   3 | codex  |        5 |   1 |        9 |   4 |   3 |       10.8 |    1.8 |    14.3% | $0.25 |    $0.08 |     1.5 |
|   4 | codex  |        6 |   0 |        9 |   1 |   6 |        9.1 |    0.1 |     1.0% | $0.25 |    $0.11 |     1.7 |
|   5 | codex  |        5 |   1 |       10 |   2 |   4 |       10.4 |    0.4 |     3.8% | $0.21 |    $0.12 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       24 |       27.3 |    3.3 |    13.4% |       – |
| all sources | Chao2     |        16 |       24 |        5.0 |    3.3 |    13.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                           | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Moving over the panel leaves the last page subject outlined                                                        | packages/panel/src/picking.ts:55 (onMove)       |     – |     0 | low      |
| D2  | Failed custom picking swallows the click and leaves picking armed                                                  | packages/panel/src/picking.ts:60 (onClick)      |     – |     0 | medium   |
| D3  | A negative-size DOMRect produces an incorrect outline.                                                             | packages/panel/src/outline.ts:25 (Outline.show) |     – |     0 | low      |
| D4  | Picking misses a registered element inside an open shadow root.                                                    | packages/panel/src/picking.ts:40 (at)           |     – |     0 | medium   |
| D5  | When picking, a container inside a shadow root wins over the registered slotted element directly under the pointer | packages/panel/src/picking.ts:45 (at)           |     – |     0 | medium   |
| D6  | A transformed body offsets outlines and circles from their client coordinates                                      | packages/panel/src/outline.ts:22 (Outline.show) |     – |     0 | medium   |
| D7  | Custom page picking cannot select a subject whose value is undefined                                               | packages/panel/src/picking.ts:39 (at)           |     – |     0 | low      |
| D8  | The page hover outline stays visible when the pointer leaves the document                                          | packages/panel/src/picking.ts:87 (arm)          |     – |     0 | low      |
| D9  | Scrolling leaves a visible outline at the subject's old screen coordinates                                         | packages/panel/src/picking.ts:21 (outline)      |     – |     0 | medium   |
| D10 | While page picking with a stationary pointer, the outline stays behind when the subject under it animates away     | packages/panel/src/picking.ts:35 (follow)       |     – |     0 | medium   |
| D11 | Clicking an unrelated overlay can pick a DOM subject obscured beneath it                                           | packages/panel/src/picking.ts:78 (at)           |     – |     0 | medium   |
| D12 | Keyboard activation while picking can pick an unrelated scene subject at the viewport origin                       | packages/panel/src/picking.ts:114 (onClick)     |     – |     0 | medium   |
| D13 | An outline callback that disposes the agent can leave an overlay behind after disposal                             | packages/panel/src/picking.ts:24 (redraw)       |     – |     0 | low      |
| D14 | Function subjects are held strongly and can change ids after a temporary disappearance                             | packages/panel/src/ids.ts:9 (Ids.of)            |     – |     0 | low      |
| D15 | Paths containing dots or brackets overwrite other pose values                                                      | packages/panel/src/pose.ts:15 (flatten)         |     – |     0 | medium   |
| D16 | Pose fields deeper than three segments vanish from plots                                                           | packages/panel/src/pose.ts:14 (flatten)         |     – |     0 | low      |
| D17 | A pose field named __proto__ is dropped                                                                            | packages/panel/src/pose.ts:46 (readPose)        |     – |     0 | low      |
| D18 | Flatten drops an own numeric pose field named __proto__.                                                           | packages/panel/src/pose.ts:8 (flatten)          |     – |     0 | low      |
| D19 | Pulling a one-component vector that has no kind changes its plot key                                               | packages/panel/src/pose.ts:114 (pulledPose)     |     – |     0 | low      |
| D20 | Pulling only some channels leaves the plots of the other channels empty                                            | packages/panel/src/pose.ts:119 (pulledPose)     |     – |     0 | medium   |
| D21 | Pulling a pose turns an absent color into a transparent color sample instead of leaving it absent                  | packages/panel/src/pose.ts:113 (pulledPose)     |     – |     0 | low      |
| D22 | Backfill timestamps disagree with live samples on a grid                                                           | packages/panel/src/samples.ts:51 (backfill)     |     – |     0 | medium   |
| D23 | Object subject IDs survive pruning as long as the app keeps the objects                                            | packages/panel/src/ids.ts:32 (Ids.prune)        |     4 |     1 | medium   |
| D24 | A role-only probe overwrites the full pose in the panel                                                            | packages/panel/src/samples.ts:16 (sampleOf)     |     – |     0 | medium   |
| D25 | A later host pull cannot replace an earlier probe in the same frame                                                | packages/panel/src/samples.ts:16 (sampleOf)     |     – |     0 | medium   |
| D26 | Aliased pull columns give different channels the same plotted value                                                | packages/panel/src/pose.ts:114 (pulledPose)     |     – |     0 | low      |
| D27 | Pointer capture makes picking use the capture target instead of the subject under the pointer                      | packages/panel/src/picking.ts:122 (onMove)      |     1 |     5 | medium   |
| D28 | A pick callback that disarms picking can still consume the click and select a subject                              | packages/panel/src/picking.ts:132 (onClick)     |     1 |     5 | medium   |
| D29 | A transformed page root displaces and scales the subject outline                                                   | packages/panel/src/outline.ts:22 (Outline.show) |     1 |     2 | medium   |
| D30 | Pulling a one-element array channel moves its value to a different plot series                                     | packages/panel/src/pose.ts:117 (pulledPose)     |     1 |     3 | medium   |
| D31 | Moving from the panel to the page under a stationary pointer never restores hover                                  | packages/panel/src/picking.ts:124 (onMove)      |     2 |     2 | medium   |
| D32 | A delayed frame fills missing channels from a newer visit                                                          | packages/panel/src/samples.ts:35 (sampleOf)     |     2 |     2 | medium   |
| D33 | Hovering a hidden subject draws an outline at the viewport origin                                                  | packages/panel/src/picking.ts:65 (redraw)       |     2 |     1 | low      |
| D34 | The outline is hidden behind modal dialogs                                                                         | packages/panel/src/outline.ts:22 (Outline.show) |     2 |     3 | medium   |
| D35 | A throwing row outline can leave the pick control showing that it is armed                                         | packages/panel/src/picking.ts:167 (arm)         |     3 |     2 | medium   |
| D36 | On a grid, backfill can stamp samples outside its ten-second window                                                | packages/panel/src/samples.ts:68 (backfill)     |     5 |     1 | low      |
