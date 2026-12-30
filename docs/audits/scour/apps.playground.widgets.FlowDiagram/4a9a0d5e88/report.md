# apps.playground.widgets.FlowDiagram: saturation

Repeated blind reviews of the area `apps.playground.widgets.FlowDiagram` (9 files, 570 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.42, or 40 occasions have run.
Stopped: D21 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report apps.playground.widgets.FlowDiagram` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.28 |    $0.02 |     1.9 |
|   2 | codex  |        7 |   2 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.19 |    $0.03 |     1.5 |
|   3 | codex  |        6 |   1 |       15 |   6 |   6 |       17.0 |    2.0 |    11.1% | $0.22 |    $0.05 |     1.6 |
|   4 | codex  |       13 |   3 |       18 |   6 |   5 |       20.7 |    2.7 |     9.6% | $0.33 |    $0.06 |     2.2 |
|   5 | codex  |        9 |   0 |       18 |   4 |   5 |       19.3 |    1.3 |     4.9% | $0.26 |    $0.07 |     2.0 |
|   6 | codex  |        3 |   3 |       21 |   7 |   5 |       25.1 |    4.1 |    10.3% | $0.25 |    $0.07 |     1.6 |
|   7 | codex  |        4 |   1 |       22 |   5 |   8 |       23.3 |    1.3 |     5.7% | $0.24 |    $0.08 |     1.7 |
|   8 | codex  |        5 |   2 |       24 |   6 |   7 |       26.3 |    2.3 |     7.3% | $0.31 |    $0.09 |     1.9 |
|   9 | codex  |        5 |   3 |       27 |   9 |   6 |       33.0 |    6.0 |    11.5% | $0.27 |    $0.09 |     1.8 |
|  10 | codex  |        5 |   0 |       27 |   7 |   7 |       30.1 |    3.1 |     8.0% | $0.34 |    $0.10 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       10.8 |    1.8 |    10.2% |       – |
| all sources | Chao2     |        10 |       27 |       10.0 |    3.1 |     8.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                                                | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Crowded drops owner-to-child edges from its preset diagrams                              | apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:104 (Crowded.render) |     1 |     5 | medium   |
| D2  | Vertical named input rows and horizontal parameter routing disagree about the input side | apps/playground/src/widgets/FlowDiagram/edges.ts:15 (portsOf)                        |     1 |     3 | medium   |
| D3  | The default connection rule accepts a drag back to its starting port                     | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:137 (FlowDiagram)            |     1 |     1 | medium   |
| D4  | Port tone and hiding are dropped when a diagram is read-only                             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:157 (FlowDiagram)            |     1 |     2 | low      |
| D5  | Port labels never reach ports on group boxes                                             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:94 (FlowDiagram)             |     1 |     1 | low      |
| D6  | Collapsed IDs accumulate after their nodes disappear                                     | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:76 (FlowDiagram)             |     1 |     5 | low      |
| D7  | Hold makes the direction control leave existing nodes in the previous layout             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)             |     1 |     2 | medium   |
| D8  | Crowded removes blend weights from the blend preset's voices                             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:109 (Crowded.render) |     1 |     5 | medium   |
| D9  | The flow stories compile unnamed mixes                                                   | apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:24 (VIEWS.flow)      |     1 |     3 | low      |
| D10 | An existing port can keep its old color after portTone changes                           | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:126 (FlowDiagram)            |     1 |     4 | medium   |
| D11 | Collapsing a step retargets its named parameter edge                                     | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:100 (FlowDiagram)            |     1 |     2 | medium   |
| D12 | Edge scene IDs can still collide with node IDs                                           | apps/playground/src/widgets/FlowDiagram/edges.ts:19 (idOf)                           |     1 |     4 | low      |
| D13 | Timing edges silently discard explicitly named destination ports.                        | apps/playground/src/widgets/FlowDiagram/edges.ts:30 (edgesOf)                        |     2 |     4 | medium   |
| D14 | Named inputs can alias compass ports.                                                    | apps/playground/src/widgets/FlowDiagram/style.ts:75 (rowsOf)                         |     2 |     2 | low      |
| D15 | Clearing dragged positions leaves nodes pinned while editing                             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)             |     3 |     3 | medium   |
| D16 | An abandoned render can supply positions to the next held layout                         | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:118 (FlowDiagram)            |     4 |     2 | low      |
| D17 | An abandoned render can change which connections the visible diagram accepts             | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:125 (FlowDiagram)            |     4 |     1 | low      |
| D18 | Hot reload accumulates unreleased font and outline registrations                         | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:19 (module initialization)   |     4 |     1 | low      |
| D19 | Crowded story drops announced marks that its copied voices wait for                      | apps/playground/src/widgets/FlowDiagram/crowded.ts:19 (crowdedComposition)           |     6 |     3 | medium   |
| D20 | Bounded outlines pin ends that the clamp moves                                           | apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:69 (endsOf)                  |     6 |     4 | low      |
| D21 | Controls carries a picked node into presets that do not contain it                       | apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:44 (Controlled)      |     6 |     5 | low      |
| D22 | Removing one explicit pin resets the layout of other held nodes                          | apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:128 (DrawnFlowDiagram)       |     7 |     3 | medium   |
| D23 | Crowded layout sends duplicate voice names to the mix compiler                           | apps/playground/src/widgets/FlowDiagram/crowded.ts:6 (ownedIn)                       |     8 |     2 | medium   |
| D24 | Connection callbacks can receive named input IDs outside the documented compass names    | apps/playground/src/widgets/FlowDiagram/types.ts:71 (FlowEnd)                        |     8 |     1 | low      |
| D25 | Bounded outlines draw the same cutoff for different bounds                               | apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:146 (foldOutlineFor)         |     9 |     2 | medium   |
| D26 | Bounded sum and multiply outlines show no lines gathering at either cutoff               | apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:112 (outline)                |     9 |     1 | low      |
| D27 | A timing edge silently drops its parameter routing                                       | apps/playground/src/widgets/FlowDiagram/edges.ts:43 (edgesOf)                        |     9 |     1 | low      |
