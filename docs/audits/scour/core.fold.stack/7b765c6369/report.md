# core.fold.stack: saturation

Repeated blind reviews of the area `core.fold.stack` (4 files, 930 lines) at the frozen commit
`7b765c6369`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.5%). The next defect should cost about $0.31. `skulkr scour report core.fold.stack` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.57 |    $0.08 |     4.0 |
|   2 | codex  |        6 |   5 |       12 |  11 |   1 |       25.8 |   13.8 |    71.6% | $0.44 |    $0.08 |     2.8 |
|   3 | codex  |       11 |   4 |       16 |   9 |   6 |       20.5 |    4.5 |    22.5% | $0.62 |    $0.10 |     4.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       28 |       33.0 |    5.0 |    15.5% |       – |
| all sources | Chao2     |         6 |       28 |        3.0 |    5.0 |    15.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                                                       | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Standalone fold loses a channel literally named __proto__                                   | src/engine/fold/stack.ts:25 (fold)                                                          |     – |     0 | low      |
| D2  | Standalone fold treats inherited properties in a partial delta as contributions             | src/engine/fold/stack.ts:33 (fold)                                                          |     – |     0 | medium   |
| D3  | Clamping a rest-less typed array writes into the caller's delta                             | src/engine/fold/fold.ts:198 (bound)                                                         |     – |     0 | medium   |
| D4  | Stock numeric interpolation can miss the far stop                                           | src/engine/fold/channels.ts:8 (lerpNumber)                                                  |     – |     0 | low      |
| D5  | A sparse patch can leave its rest-less channel switched on across the off threshold         | src/engine/fold/fold.ts:153 (apply)                                                         |     – |     0 | medium   |
| D6  | A copied object rest makes an idle mix report activity                                      | src/engine/fold/fold.ts:52 (restsAt)                                                        |     3 |     1 | medium   |
| D7  | A cyclic array rest overflows the rest comparison                                           | src/engine/fold/fold.ts:38 (near)                                                           |     – |     0 | low      |
| D8  | Numeric interpolation can overflow at an interior weight between finite stops.              | src/engine/fold/channels.ts:8 (lerpNumber)                                                  |     – |     0 | low      |
| D9  | A standalone in-place fold can mutate a channel's class-instance rest.                      | src/engine/fold/stack.ts:25 (fold)                                                          |     – |     0 | medium   |
| D10 | Full-weight multiplication can turn a nonzero factor into zero.                             | src/engine/fold/channels.ts:85 (toward), src/engine/fold/channels.ts:154 (foldNumber)       |     – |     0 | low      |
| D11 | A union of vector lengths is typed as only its smallest length.                             | src/engine/fold/channels.ts:308 (NumberTuple)                                               |     – |     0 | low      |
| D12 | Writing a fractional bound into a typed array can leave the stored value outside the range. | src/engine/fold/fold.ts:198 (bound)                                                         |     – |     0 | low      |
| D13 | An unchanged infinite numeric rest is never reported as at rest                             | src/engine/fold/fold.ts:34 (near)                                                           |     – |     0 | low      |
| D14 | A channel named __proto__ disappears from a blank pose                                      | src/engine/fold/blank.ts:24 (Pose)                                                          |     – |     0 | low      |
| D15 | Changing a stock scalar's merge leaves the mix using its old arithmetic                     | src/engine/fold/channels.ts:201 (scalarOp)                                                  |     1 |     2 | medium   |
| D16 | A rest-less numeric tuple has no usable column width                                        | src/engine/fold/channels.ts:156 (axesOf)                                                    |     1 |     2 | medium   |
| D17 | A callable field in a plain-object rest makes pose creation throw                           | src/engine/fold/blank.ts:26 (blanks)                                                        |     1 |     1 | medium   |
| D18 | A nested probe can overwrite the record another subject just acquired                       | src/engine/fold/fold.ts:407 (foldSharers)                                                   |     1 |     2 | medium   |
| D19 | A nested read during pose creation can change which lanes a retarget reads                  | src/engine/fold/fold.ts:249 (folded)                                                        |     1 |     3 | medium   |
| D20 | An unchanged rest containing a Date is reported as active                                   | src/engine/fold/fold.ts:38 (restsAt)                                                        |     1 |     1 | low      |
| D21 | Standalone fold silently treats a channel with a rest and no scale as a switch              | src/engine/fold/stack.ts:38 (fold)                                                          |     1 |     2 | medium   |
| D22 | Standalone fold's type requires the last value even though it may be absent                 | src/engine/fold/stack.ts:16 (fold)                                                          |     2 |     2 | medium   |
| D23 | A class instance nested inside a copied fold rest loses its methods                         | src/engine/fold/blank.ts:38 (checkFoldCopy)                                                 |     2 |     2 | medium   |
| D24 | Standalone fold's docs say rest-less channels are replaced, but they still merge            | src/engine/fold/stack.ts:10 (fold)                                                          |     2 |     1 | low      |
| D25 | Bounds reject a representable value when the typed array comes from another realm           | src/engine/fold/fold.ts:195 (bound)                                                         |     2 |     1 | low      |
| D26 | Folding a last value drops named (non-index) fields on an array                             | src/engine/fold/fold.ts:96 (merged)                                                         |     2 |     1 | low      |
| D27 | Blank poses call a rest's custom copy method with the wrong receiver                        | src/engine/fold/blank.ts:30 (blanks)                                                        |     3 |     1 | medium   |
| D28 | Two laned replacement colors share one output array, so one overwrites the other            | src/engine/fold/blank.ts:50 (exclusiveArray), src/engine/fold/blank.ts:72 (createExclusive) |     3 |     1 | medium   |
| D29 | Reusing an output array can overwrite a different channel's rest                            | src/engine/fold/fold.ts:303 (foldWith)                                                      |     3 |     1 | medium   |
| D30 | Blank poses put the __proto__ channel ahead of kit channels declared before it              | src/engine/fold/blank.ts:29 (blanks)                                                        |     – |     0 | low      |
| D31 | Blank pose creation calls a custom channel copier with the wrong receiver                   | src/engine/fold/blank.ts:31 (blanks)                                                        |     – |     0 | medium   |
