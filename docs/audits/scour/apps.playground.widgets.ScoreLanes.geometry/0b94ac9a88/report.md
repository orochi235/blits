# apps.playground.widgets.ScoreLanes.geometry: saturation

Repeated blind reviews of the area `apps.playground.widgets.ScoreLanes.geometry` (2 files, 664 lines) at the frozen commit
`0b94ac9a88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D25 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report apps.playground.widgets.ScoreLanes.geometry` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.32 |    $0.06 |     2.3 |
|   2 | codex  |        7 |   2 |        7 |   2 |   5 |        7.2 |    0.2 |     2.8% | $0.28 |    $0.09 |     1.9 |
|   3 | codex  |        5 |   1 |        8 |   3 |   1 |        9.0 |    1.0 |    13.2% | $0.32 |    $0.11 |     2.1 |
|   4 | codex  |        8 |   5 |       13 |   7 |   2 |       22.2 |    9.2 |    23.5% | $0.42 |    $0.10 |     2.5 |
|   5 | codex  |        6 |   0 |       13 |   6 |   1 |       19.0 |    6.0 |    17.9% | $0.33 |    $0.13 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        20 |       21 |       55.2 |   34.2 |    27.4% |       – |
| all sources | Chao2     |        20 |       21 |        5.0 |   34.2 |    27.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                                                                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A temporary pass reduction permanently shortens the story clip's fade                                         | apps/playground/src/widgets/ScoreLanes/story-clip-edit.ts:12 (clipEdit)                                                       |     – |     0 | medium   |
| D2  | A viewport ending during fade-in produces a polygon that doubles back                                         | apps/playground/src/widgets/ScoreLanes/geometry.ts:69 (slopePolygon)                                                          |     – |     0 | medium   |
| D3  | A group cut can draw a clip before it starts                                                                  | apps/playground/src/widgets/ScoreLanes/geometry.ts:79 (clipPolygon)                                                           |     – |     0 | medium   |
| D4  | Group fade can make a clip outline cross itself                                                               | apps/playground/src/widgets/ScoreLanes/geometry.ts:82 (clipPolygon)                                                           |     – |     0 | medium   |
| D5  | Nonoverlapping brackets use separate columns when clips arrive out of lane order                              | apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets)                                                        |     – |     0 | low      |
| D6  | A label column wider than the score removes the entire ruler                                                  | apps/playground/src/widgets/ScoreLanes/geometry.ts:38 (rulerTicks)                                                            |     – |     0 | low      |
| D7  | A blank lane truncates a header's block before deeper rows.                                                   | apps/playground/src/widgets/ScoreLanes/geometry.ts:141 (blockEnd)                                                             |     – |     0 | low      |
| D8  | A clip starting before zero can draw into the label column.                                                   | apps/playground/src/widgets/ScoreLanes/geometry.ts:64 (slopePolygon)                                                          |     – |     0 | medium   |
| D9  | A header entering partway through its fade redraws the fade from zero                                         | apps/playground/src/widgets/ScoreLanes/geometry.ts:126 (headerExtent)                                                         |     – |     0 | medium   |
| D10 | Pass dividers before time zero can draw through the lane label                                                | apps/playground/src/widgets/ScoreLanes/geometry.ts:227 (passLines)                                                            |     – |     0 | low      |
| D11 | A clip entering during its group's fade-out draws at full height                                              | apps/playground/src/widgets/ScoreLanes/geometry.ts:116 (fallStart)                                                            |     – |     0 | low      |
| D12 | A group cut before an interrupted fade-in makes the clip appear too loud                                      | apps/playground/src/widgets/ScoreLanes/geometry.ts:218 (clipPolygon)                                                          |     – |     0 | medium   |
| D13 | Wide announced mark labels can overprint ruler ticks                                                          | apps/playground/src/widgets/ScoreLanes/geometry.ts:75 (clearTicks)                                                            |     – |     0 | low      |
| D14 | Link drops can choose a clip end that is outside the viewport                                                 | apps/playground/src/widgets/ScoreLanes/gesture.ts:129 (useGesture.onUp)                                                       |     – |     0 | medium   |
| D15 | Dragging an open-loop arrow can leave several passes instead of one                                           | apps/playground/src/widgets/ScoreLanes/gesture.ts:150 (useGesture.onUp)                                                       |     – |     0 | medium   |
| D16 | Alt-dragging from an open group's right edge writes its start anchor                                          | apps/playground/src/widgets/ScoreLanes/gesture.ts:84 (beginHeaderLink)                                                        |     – |     0 | medium   |
| D17 | Releasing an open-loop arrow far above or below its lane can count as a click                                 | apps/playground/src/widgets/ScoreLanes/gesture.ts:147 (onUp)                                                                  |     – |     0 | low      |
| D18 | A mouse drag stays active after its initiating button is released during a chord                              | apps/playground/src/widgets/ScoreLanes/gesture.ts:106 (onMove)                                                                |     – |     0 | low      |
| D19 | Dropping a group link can target an open group header's fabricated right edge, an end the group does not have | apps/playground/src/widgets/ScoreLanes/gesture.ts:131 (useGesture)                                                            |     – |     0 | medium   |
| D20 | Dropping a link on the right half of an open loop anchors to an end that never occurs                         | apps/playground/src/widgets/ScoreLanes/gesture.ts:131 (useGesture.onUp)                                                       |     – |     0 | medium   |
| D21 | A locked score clip captures a touch it cannot use                                                            | apps/playground/src/widgets/ScoreLanes/gesture.ts:64 (useGesture)                                                             |     – |     0 | low      |
| D22 | The score retains pointer capture after a chorded gesture ends                                                | apps/playground/src/widgets/ScoreLanes/gesture.ts:149 (onMove), apps/playground/src/widgets/ScoreLanes/Strips.tsx:71 (Strips) |     – |     0 | low      |
| D23 | Releasing a link drag over blank lane space creates a link                                                    | apps/playground/src/widgets/ScoreLanes/gesture.ts:174 (useGesture.onUp)                                                       |     – |     0 | medium   |
| D24 | A finite end beyond the score is offered as a visible link target                                             | apps/playground/src/widgets/ScoreLanes/gesture.ts:179 (useGesture.onUp)                                                       |     – |     0 | medium   |
| D25 | Cropped announcements can extend past the edge of the score                                                   | apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)                                                           |     1 |     5 | low      |
| D26 | A repeated announcement can appear twice in a merged label                                                    | apps/playground/src/widgets/ScoreLanes/geometry.ts:118 (markLabels)                                                           |     1 |     3 | low      |
| D27 | A group fade can start late when its header is widened                                                        | apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)                                                         |     1 |     4 | low      |
| D28 | Resolving a mark-label collision absorbs a label that never overlapped                                        | apps/playground/src/widgets/ScoreLanes/geometry.ts:124 (markLabels)                                                           |     1 |     5 | low      |
| D29 | Starting and dropping a link at the same header midpoint choose different edges                               | apps/playground/src/widgets/ScoreLanes/gesture.ts:124 (useGesture)                                                            |     1 |     3 | low      |
| D30 | A group that ended before the score still gets a header bar and accepts link drops                            | apps/playground/src/widgets/ScoreLanes/geometry.ts:203 (headerExtent)                                                         |     2 |     1 | medium   |
| D31 | Long ruler tick labels can overlap each other away from the endpoint                                          | apps/playground/src/widgets/ScoreLanes/geometry.ts:151 (clearTicks)                                                           |     2 |     1 | low      |
| D32 | Dropping a link on a clip's visible outline can miss the clip                                                 | apps/playground/src/widgets/ScoreLanes/gesture.ts:179 (useGesture)                                                            |     3 |     3 | low      |
| D33 | Shortening a mark label can split an emoji                                                                    | apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)                                                           |     4 |     1 | low      |
| D34 | A member loses its group's fade when both are anchored to end together                                        | apps/playground/src/widgets/ScoreLanes/geometry.ts:295 (clipPolygon)                                                          |     4 |     2 | medium   |
| D35 | A nested clip drops overlapping fade-outs of its other owners                                                 | apps/playground/src/widgets/ScoreLanes/geometry.ts:295 (clipPolygon)                                                          |     4 |     1 | medium   |
| D36 | A group that starts after its owner has ended gets a visible bar                                              | apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)                                                         |     4 |     1 | low      |
| D37 | Dragging an open loop's arrow to the right never sets an end                                                  | apps/playground/src/widgets/ScoreLanes/gesture.ts:165 (editAt)                                                                |     4 |     1 | medium   |
