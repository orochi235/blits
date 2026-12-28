# apps.playground.app.DiagramTabs: saturation

Repeated blind reviews of the area `apps.playground.app.DiagramTabs` (9 files, 472 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.25. `skulkr ledger report apps.playground.app.DiagramTabs` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        4 |   4 |   0 |          – |      – |        – | $0.21 |    $0.05 |     1.6 |
|   2 | codex  |        5 |   2 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.23 |    $0.07 |     1.9 |
|   3 | codex  |        4 |   1 |        7 |   5 |   0 |       13.7 |    6.7 |    36.4% | $0.19 |    $0.09 |     1.5 |
|   4 | codex  |        5 |   2 |        9 |   6 |   1 |       14.6 |    5.6 |    36.0% | $0.27 |    $0.10 |     1.5 |
|   5 | codex  |        5 |   0 |        9 |   5 |   1 |       13.0 |    4.0 |    23.9% | $0.28 |    $0.13 |     1.8 |
|   6 | codex  |        3 |   2 |       11 |   7 |   1 |       19.8 |    8.8 |    31.5% | $0.19 |    $0.12 |     1.2 |
|   7 | codex  |        2 |   1 |       12 |   7 |   2 |       22.5 |   10.5 |    27.8% | $0.21 |    $0.13 |     1.5 |
|   8 | codex  |        1 |   0 |       12 |   7 |   1 |       21.2 |    9.2 |    28.0% | $0.20 |    $0.15 |     1.3 |
|   9 | codex  |        3 |   1 |       13 |   7 |   2 |       23.9 |   10.9 |    24.2% | $0.21 |    $0.15 |     1.4 |
|  10 | codex  |        2 |   2 |       15 |   9 |   2 |       33.2 |   18.2 |    29.6% | $0.27 |    $0.15 |     1.9 |
|  11 | codex  |        1 |   0 |       15 |   8 |   3 |       24.7 |    9.7 |    24.8% | $0.24 |    $0.17 |     1.8 |
|  12 | codex  |        1 |   0 |       15 |   8 |   2 |       29.7 |   14.7 |    24.7% | $0.21 |    $0.18 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        13 |       15 |       12.0 |   14.8 |    24.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                    | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Both retains dragged positions for deleted nodes indefinitely                                 | apps/playground/src/app/BothPanel.tsx:103 (BothPanel)    |     1 |     6 | medium   |
| D2  | Both's layout reset leaves the dragged nodes where they were                                  | apps/playground/src/app/BothPanel.tsx:80 (BothPanel)     |     1 |     5 | medium   |
| D3  | Diagram background clicks cannot clear the shared selection                                   | apps/playground/src/app/DeskPanel.tsx:37 (DeskPanel)     |     1 |     4 | low      |
| D4  | A nonnumeric stagger result can crash the Flow panel                                          | apps/playground/src/app/FlowPanel.tsx:27 (FlowPanel)     |     1 |     1 | medium   |
| D5  | Flow's stagger grid ignores the level slider values used on replay                            | apps/playground/src/app/FlowPanel.tsx:27 (FlowPanel)     |     1 |     1 | low      |
| D6  | Port labels omit groups drawn as boxes.                                                       | apps/playground/src/app/BothPanel.tsx:113 (BothPanel)    |     2 |     3 | medium   |
| D7  | Both's editing controls and instructions overflow a narrow diagram column.                    | apps/playground/src/app/FlowPanel.module.css:8 (.crumbs) |     2 |     1 | low      |
| D8  | A wide desk can expand past the diagram column instead of scrolling inside it.                | apps/playground/src/app/DiagramTabs.module.css:6         |     3 |     1 | medium   |
| D9  | Diagram selection drops an empty ID accepted in a shared composition                          | apps/playground/src/app/FlowPanel.tsx:78 (FlowPanel)     |     4 |     2 | low      |
| D10 | useSize keeps reporting a previous element's dimensions after detachment                      | apps/playground/src/app/useSize.ts:11 (useSize)          |     4 |     1 | low      |
| D11 | Box captions and parameters can stay stale after a composition edit                           | apps/playground/src/app/flowKey.ts:32 (flowKey)          |     6 |     4 | medium   |
| D12 | Dragging a node in one preset pins a different preset's node                                  | apps/playground/src/app/BothPanel.tsx:30 (BothPanel)     |     6 |     2 | medium   |
| D13 | A playback stamp update keeps Flow's layout pinned during later header clicks                 | apps/playground/src/app/FlowPanel.tsx:47 (FlowPanel)     |     7 |     1 | low      |
| D14 | Opening a preset can leave Flow showing only a channel that the new composition does not have | apps/playground/src/app/FlowPanel.tsx:26 (FlowPanel)     |     9 |     1 | low      |
| D15 | Both retains layouts for openings that undo can no longer reach                               | apps/playground/src/app/DiagramTabs.tsx:45 (DiagramTabs) |    10 |     3 | low      |
| D16 | A new composition inherits the previous Desk's scroll position                                | apps/playground/src/app/DiagramTabs.tsx:75 (DiagramTabs) |    10 |     1 | low      |
