# apps.playground.widgets.ScoreLanes.index: saturation

Repeated blind reviews of the area `apps.playground.widgets.ScoreLanes.index` (6 files, 777 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D39 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.20. `skulkr scour report apps.playground.widgets.ScoreLanes.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       17 |  17 |       17 |  17 |   0 |          – |      – |        – | $0.15 |    $0.01 |     1.7 |
|   2 | codex  |       15 |   4 |       21 |  11 |  10 |       24.0 |    3.0 |    12.6% | $0.22 |    $0.02 |     1.9 |
|   3 | codex  |       13 |   0 |       21 |   7 |   4 |       25.1 |    4.1 |     9.9% | $0.25 |    $0.03 |     1.9 |
|   4 | codex  |       13 |   2 |       23 |   7 |   4 |       27.6 |    4.6 |     8.7% | $0.21 |    $0.04 |     1.8 |
|   5 | codex  |       18 |   4 |       27 |  11 |   1 |       49.0 |   22.0 |    13.8% | $0.23 |    $0.04 |     2.0 |
|   6 | codex  |       11 |  11 |       38 |  22 |   1 |      134.3 |   96.3 |    24.8% | $0.27 |    $0.03 |     1.7 |
|   7 | codex  |       10 |   2 |       40 |  16 |   9 |       52.2 |   12.2 |    13.9% | $0.24 |    $0.04 |     1.3 |
|   8 | codex  |        7 |   3 |       43 |  18 |   7 |       63.3 |   20.3 |    15.6% | $0.23 |    $0.04 |     1.2 |
|   9 | codex  |        8 |   0 |       43 |  15 |   7 |       57.3 |   14.3 |    12.0% | $0.26 |    $0.05 |     1.5 |
|  10 | codex  |       10 |   0 |       43 |  13 |   7 |       53.9 |   10.9 |     9.5% | $0.25 |    $0.05 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       16 |       16.3 |    0.3 |     1.7% |       – |
| all sources | Chao2     |        10 |       43 |       10.0 |   10.9 |     9.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                                  | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | The ruler clips its last label when the duration lands on a tick                     | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)            |     1 |     5 | low      |
| D2  | Clip drags commit the last preview instead of the release position                   | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (onUp)       |     1 |     5 | medium   |
| D3  | A second pointer can hijack a score gesture                                          | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:88 (onMove)      |     1 |     5 | medium   |
| D4  | The loop-end button cannot end a loop on pointer activation                          | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (onUp)       |     1 |     2 | medium   |
| D5  | Keyboard pass edits skip valid stops                                                 | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (keyEdit)    |     1 |     5 | medium   |
| D6  | Link endpoints stay behind while a clip is dragged                                   | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:149 (edgeAt)     |     1 |     4 | medium   |
| D7  | Group drops can fire outside the score                                               | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (onUp)       |     1 |     5 | medium   |
| D8  | Secondary mouse buttons start score edits                                            | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:68 (capture)     |     1 |     4 | medium   |
| D9  | Scrubbing omits the pointer's release position                                       | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:96 (onUp)        |     1 |     3 | medium   |
| D10 | Collapsing the score hides announced marks                                           | apps/playground/src/widgets/ScoreLanes/Strips.tsx:58 (Strips)          |     1 |     3 | medium   |
| D11 | Announced labels can overprint the ruler's seconds                                   | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:310 (Lanes)      |     1 |     1 | low      |
| D12 | The visible end handle drags from the hidden natural end                             | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:94 (onMove)      |     1 |     1 | medium   |
| D13 | A viewport ending during fade-in produces a polygon that doubles back                | apps/playground/src/widgets/ScoreLanes/geometry.ts:69 (slopePolygon)   |     1 |     5 | medium   |
| D14 | A group cut can draw a clip before it starts                                         | apps/playground/src/widgets/ScoreLanes/geometry.ts:79 (clipPolygon)    |     1 |     4 | medium   |
| D15 | Group fade can make a clip outline cross itself                                      | apps/playground/src/widgets/ScoreLanes/geometry.ts:82 (clipPolygon)    |     1 |     1 | medium   |
| D16 | Nonoverlapping brackets use separate columns when clips arrive out of lane order     | apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets) |     1 |     5 | low      |
| D17 | A label column wider than the score removes the entire ruler                         | apps/playground/src/widgets/ScoreLanes/geometry.ts:38 (rulerTicks)     |     1 |     1 | low      |
| D18 | The closed score mixes scrub input from multiple fingers.                            | apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)          |     2 |     3 | medium   |
| D19 | The ruler can expose a value above its ARIA maximum.                                 | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)            |     2 |     4 | medium   |
| D20 | A blank lane truncates a header's block before deeper rows.                          | apps/playground/src/widgets/ScoreLanes/geometry.ts:141 (blockEnd)      |     2 |     1 | low      |
| D21 | A skipped clip looks played when the lanes are closed.                               | apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)          |     2 |     3 | medium   |
| D22 | The collapsed scrubber ignores the pointer's release coordinate.                     | apps/playground/src/widgets/ScoreLanes/Strips.tsx:45 (Strips)          |     4 |     1 | low      |
| D23 | The ruler's playhead disappears when its position exceeds the score duration.        | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)            |     4 |     1 | medium   |
| D24 | A clip starting before zero can draw into the label column.                          | apps/playground/src/widgets/ScoreLanes/geometry.ts:64 (slopePolygon)   |     5 |     1 | medium   |
| D25 | The open-loop end handle ignores how far it was dragged.                             | apps/playground/src/widgets/ScoreLanes/drag.ts:30 (endEdit)            |     5 |     1 | medium   |
| D26 | Increasing a long clip with the keyboard can shorten it.                             | apps/playground/src/widgets/ScoreLanes/drag.ts:18 (nearest)            |     5 |     1 | low      |
| D27 | Links to missing marks appear attached to an unrelated edge.                         | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:154 (Lanes)      |     5 |     1 | medium   |
| D28 | The ruler clips its last label when the duration lands on a tick                     | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)            |     – |     0 | low      |
| D29 | Collapsing the score hides announced marks                                           | apps/playground/src/widgets/ScoreLanes/Strips.tsx:58 (Strips)          |     – |     0 | medium   |
| D30 | The closed score mixes scrub input from multiple fingers.                            | apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)          |     – |     0 | medium   |
| D31 | The ruler can expose a value above its ARIA maximum.                                 | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)            |     – |     0 | medium   |
| D32 | A skipped clip looks played when the lanes are closed.                               | apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)          |     – |     0 | medium   |
| D33 | The collapsed scrubber ignores the pointer's release coordinate.                     | apps/playground/src/widgets/ScoreLanes/Strips.tsx:45 (Strips)          |     – |     0 | low      |
| D34 | The ruler's playhead disappears when its position exceeds the score duration.        | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)            |     – |     0 | medium   |
| D35 | Secondary mouse clicks seek the closed score.                                        | apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)          |     – |     0 | low      |
| D36 | Browser panning can cancel a touch scrub on the closed score.                        | apps/playground/src/widgets/ScoreLanes/Strips.tsx:35 (Strips)          |     – |     0 | medium   |
| D37 | Closing the lanes removes the extent and fades of unsampled headers.                 | apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)          |     – |     0 | medium   |
| D38 | The collapsed playhead disappears when the score duration shrinks past it.           | apps/playground/src/widgets/ScoreLanes/Strips.tsx:87 (Strips)          |     – |     0 | low      |
| D39 | Alt-drag can link to a clip that is waiting for placement                            | apps/playground/src/widgets/ScoreLanes/gesture.ts:120 (onUp)           |     6 |     5 | medium   |
| D40 | A link dropped on a header's visible entry can miss the header                       | apps/playground/src/widgets/ScoreLanes/gesture.ts:123 (onUp)           |     6 |     4 | medium   |
| D41 | Choosing a hatch leaves the clip's explicit hatch and the rendered hatch out of sync | apps/playground/src/widgets/ScoreLanes/clip-edit.ts:14 (clipEdit)      |     6 |     2 | low      |
| D42 | Open-score scrubbing is canceled by the browser's touch pan                          | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:124 (Lanes)      |     6 |     3 | medium   |
| D43 | Shortening a clip during a drag can leave the old engine out mark pinning its end    | apps/playground/src/widgets/ScoreLanes/clip-edit.ts:8 (clipEdit)       |     6 |     4 | medium   |
| D44 | Moving a compiled clip previews its old fade timing                                  | apps/playground/src/widgets/ScoreLanes/clip-edit.ts:7 (clipEdit)       |     6 |     4 | medium   |
| D45 | A header entering partway through its fade redraws the fade from zero                | apps/playground/src/widgets/ScoreLanes/geometry.ts:126 (headerExtent)  |     6 |     4 | medium   |
| D46 | A long fade-in cannot be cleared with Home while the clip is open-ended              | apps/playground/src/widgets/ScoreLanes/drag.ts:102 (limitEdit)         |     6 |     3 | low      |
| D47 | A secondary pointer can clear selection during an active drag                        | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:136 (Lanes)      |     6 |     1 | low      |
| D48 | A clip under a group cut disappears during a drag and jumps back on release          | apps/playground/src/widgets/ScoreLanes/drag.ts:15 (dragEdit)           |     6 |     5 | medium   |
| D49 | Links to a pending header are drawn against a bar that is hidden                     | apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:103 (edgeAt)     |     6 |     2 | low      |
| D50 | A clipped end handle snaps at the wrong pointer position when the clip fades out     | apps/playground/src/widgets/ScoreLanes/drag.ts:58 (endEdit)            |     7 |     2 | medium   |
| D51 | Returning an open-loop drag to its origin still truncates the loop                   | apps/playground/src/widgets/ScoreLanes/gesture.ts:146 (useGesture)     |     7 |     2 | medium   |
| D52 | Home cannot clear a fade out                                                         | apps/playground/src/widgets/ScoreLanes/drag.ts:103 (limitEdit)         |     8 |     2 | low      |
| D53 | A link gesture can choose the far side of a nested header                            | apps/playground/src/widgets/ScoreLanes/gesture.ts:80 (useGesture)      |     8 |     1 | medium   |
| D54 | An overlapping fade-in stays at its old slope while its handle is edited             | apps/playground/src/widgets/ScoreLanes/clip-edit.ts:12 (clipEdit)      |     8 |     2 | medium   |
