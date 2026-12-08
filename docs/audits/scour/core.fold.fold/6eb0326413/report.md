# core.fold.fold: saturation

Repeated blind reviews of the area `core.fold.fold` (3 files, 797 lines) at the frozen commit
`6eb0326413`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.2%). The next defect should cost about $0.25. `skulkr scour report core.fold.fold` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.18 |    $0.03 |     1.3 |
|   2 | codex  |       10 |   5 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.25 |    $0.04 |     2.4 |
|   3 | codex  |       10 |   1 |       13 |   4 |   3 |       14.8 |    1.8 |     8.2% | $0.22 |    $0.05 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       13 |       14.8 |    1.8 |     8.2% |       – |
| all sources | Chao2     |         3 |       13 |        3.0 |    1.8 |     8.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                                                 | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Standalone fold loses a channel literally named __proto__                                   | src/engine/fold/stack.ts:25 (fold)                                                    |     1 |     3 | low      |
| D2  | Standalone fold treats inherited properties in a partial delta as contributions             | src/engine/fold/stack.ts:33 (fold)                                                    |     1 |     3 | medium   |
| D3  | Clamping a rest-less typed array writes into the caller's delta                             | src/engine/fold/fold.ts:198 (bound)                                                   |     1 |     3 | medium   |
| D4  | Stock numeric interpolation can miss the far stop                                           | src/engine/fold/channels.ts:8 (lerpNumber)                                            |     1 |     3 | low      |
| D5  | A sparse patch can leave its rest-less channel switched on across the off threshold         | src/engine/fold/fold.ts:153 (apply)                                                   |     1 |     3 | medium   |
| D6  | A copied object rest makes an idle mix report activity                                      | src/engine/fold/fold.ts:52 (restsAt)                                                  |     1 |     1 | medium   |
| D7  | A cyclic array rest overflows the rest comparison                                           | src/engine/fold/fold.ts:38 (near)                                                     |     1 |     3 | low      |
| D8  | Numeric interpolation can overflow at an interior weight between finite stops.              | src/engine/fold/channels.ts:8 (lerpNumber)                                            |     2 |     1 | low      |
| D9  | A standalone in-place fold can mutate a channel's class-instance rest.                      | src/engine/fold/stack.ts:25 (fold)                                                    |     2 |     2 | medium   |
| D10 | Full-weight multiplication can turn a nonzero factor into zero.                             | src/engine/fold/channels.ts:85 (toward), src/engine/fold/channels.ts:154 (foldNumber) |     2 |     2 | low      |
| D11 | A union of vector lengths is typed as only its smallest length.                             | src/engine/fold/channels.ts:308 (NumberTuple)                                         |     2 |     1 | low      |
| D12 | Writing a fractional bound into a typed array can leave the stored value outside the range. | src/engine/fold/fold.ts:198 (bound)                                                   |     2 |     2 | low      |
| D13 | An unchanged infinite numeric rest is never reported as at rest                             | src/engine/fold/fold.ts:34 (near)                                                     |     3 |     1 | low      |
