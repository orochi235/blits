# core.lanes.lane: saturation

Repeated blind reviews of the area `core.lanes.lane` (1 file, 454 lines) at the frozen commit
`ae10090855`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.37). The next defect should cost about $1.92. `skulkr scour report core.lanes.lane` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.23 |    $0.12 |     1.7 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.22 |    $0.11 |     1.5 |
|   3 | codex  |        3 |   0 |        4 |   1 |   2 |        4.2 |    0.2 |     4.2% | $0.26 |    $0.18 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        4 |        4.2 |    0.2 |     4.2% |       – |
| all sources | Chao2     |         3 |        4 |        3.0 |    0.2 |     4.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                           | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A fill callback can read an older weight for a subject whose row has yet to run       | src/engine/lanes/lane.ts:95 (keepProbed)        |     1 |     3 | medium   |
| D2  | Synchronous subject removal invalidates the lane row a fill is processing             | src/engine/lanes/lane.ts:430 (Lane.remove)      |     1 |     2 | medium   |
| D3  | A lane can mark an unfinished staggered fade as fully opaque.                         | src/engine/lanes/lane.ts:293 (Lane.latestSince) |     2 |     2 | medium   |
| D4  | Removing a collected subject can clear the live mapping for a recycled motion number. | src/engine/lanes/lane.ts:435 (Lane.remove)      |     2 |     1 | low      |
