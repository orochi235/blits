# apps.playground.widgets.FlowDiagram: saturation

Repeated blind reviews of the area `apps.playground.widgets.FlowDiagram` (6 files, 570 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.47. `skulkr scour report apps.playground.widgets.FlowDiagram` rewrites this file from the ledger.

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

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       18 |       19.3 |    1.3 |     4.9% |       – |
| all sources | Chao2     |         5 |       18 |        5.0 |    1.3 |     4.9% |       – |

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
