# core.time.grid: saturation

Repeated blind reviews of the area `core.time.grid` (2 files, 466 lines) at the frozen commit
`c697bf2dc6`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D15 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.15. `skulkr scour report core.time.grid` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   5 |        6 |   6 |   0 |          – |      – |        – | $0.25 |    $0.04 |     1.5 |
|   2 | codex  |        3 |   2 |        8 |   7 |   1 |       13.3 |    5.3 |    60.5% | $0.26 |    $0.06 |     1.7 |
|   3 | codex  |        5 |   2 |       10 |   6 |   4 |       13.0 |    3.0 |    25.7% | $0.23 |    $0.07 |     1.4 |
|   4 | codex  |        3 |   0 |       10 |   4 |   5 |       11.2 |    1.2 |    12.8% | $0.18 |    $0.09 |     1.0 |
|   5 | codex  |        5 |   3 |       13 |   7 |   3 |       19.5 |    6.5 |    26.2% | $0.24 |    $0.09 |     1.6 |
|   6 | codex  |        3 |   0 |       13 |   7 |   2 |       23.2 |   10.2 |    25.1% | $0.21 |    $0.10 |     1.5 |
|   7 | codex  |        3 |   1 |       14 |   8 |   2 |       27.7 |   13.7 |    26.4% | $0.22 |    $0.11 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        12 |       21 |       25.9 |    4.9 |    14.4% |       – |
| all sources | Chao2     |        12 |       21 |        7.0 |    4.9 |    14.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                                                                  | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A held member grid can make a recorded transport grid throw during replay.             | src/engine/time/grid-set.ts:54 (setGrid)                                               |     – |     0 | medium   |
| D2  | Committing a held grid can discard its cell origin.                                    | src/engine/time/grid-set.ts:72 (setGrid)                                               |     – |     0 | medium   |
| D3  | Next-frame scheduling misses grid changes before the next cell.                        | src/engine/time/grid.ts:172 (nextBoundary)                                             |     – |     0 | medium   |
| D4  | The next-frame query looks toward larger mix times during reverse playback.            | src/engine/time/grid-set.ts:106 (nextFrameAt)                                          |     – |     0 | medium   |
| D5  | A grid transition makes a trace hold values across ungridded time.                     | src/engine/time/grid.ts:193 (boundariesIn)                                             |     – |     0 | medium   |
| D6  | A trace ending on a grid edge returns the preceding cell's value at the endpoint       | src/engine/time/grid.ts:242 (boundariesIn)                                             |     – |     0 | medium   |
| D7  | A coarse trace request can throw on unused fine-grid boundaries                        | src/engine/time/grid.ts:243 (boundariesIn)                                             |     – |     0 | low      |
| D8  | Repeating a held grid write during rewind can leave the current grid unchanged         | src/engine/time/grid-set.ts:111 (writeGrid)                                            |     1 |     4 | medium   |
| D9  | A member grid that matches the transport's is discarded while the transport grid is on | src/engine/time/grid-set.ts:56 (joinGrid), src/engine/time/grid-set.ts:106 (writeGrid) |     1 |     1 | medium   |
| D10 | An empty transport ignores its own grid when answering next                            | src/engine/time/grid-set.ts:162 (nextFrameOn)                                          |     1 |     1 | low      |
| D11 | An inert ungridded member prevents a ticker from waiting for active grid boundaries    | src/engine/time/grid-set.ts:163 (nextFrameOn)                                          |     1 |     1 | medium   |
| D12 | A recorded transport grid masks a member grid held over the tape                       | src/engine/time/grid.ts:185 (gridMarkOf)                                               |     1 |     3 | medium   |
| D13 | The next wake can skip a recorded grid change after a seek                             | src/engine/time/grid-set.ts:153 (nextFrameAt)                                          |     1 |     2 | medium   |
| D14 | A compatible pair of held grid writes loses the transport grid at promotion            | src/engine/time/grid-set.ts:185 (commitGrids)                                          |     2 |     2 | medium   |
| D15 | Writing the same grid interval does not restart its cells                              | src/engine/time/grid-set.ts:113 (writeGrid)                                            |     2 |     5 | medium   |
| D16 | A bare transport loses the grid it needs when it reverses                              | src/engine/time/grid.ts:151 (GridLine.shed)                                            |     3 |     4 | medium   |
| D17 | A seek can restore a dropped member with its untaped grid still held                   | src/engine/time/grid-set.ts:171 (heldLines)                                            |     3 |     1 | medium   |
| D18 | A held grid can become active earlier than its write when a reverse drive stops        | src/engine/time/grid-set.ts:192 (commitGrids)                                          |     5 |     1 | medium   |
| D19 | A wake listener can make a held transport grid write skip the next member              | src/engine/time/grid-set.ts:121 (writeGrid)                                            |     5 |     1 | medium   |
| D20 | The grid starts the next cell early and next reports a different transition time       | src/engine/time/grid.ts:173 (snap)                                                     |     5 |     1 | low      |
| D21 | A trace can count the same boundary repeatedly on a fine grid                          | src/engine/time/grid.ts:212 (nextBoundary), src/engine/time/grid.ts:233 (boundariesIn) |     7 |     1 | medium   |
