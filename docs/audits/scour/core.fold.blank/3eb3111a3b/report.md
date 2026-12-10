# core.fold.blank: saturation

Repeated blind reviews of the area `core.fold.blank` (3 files, 407 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.87). The next defect should cost about $0.54. `skulkr scour report core.fold.blank` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        5 |   5 |   0 |          – |      – |        – | $0.31 |    $0.06 |     3.1 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.36 |    $0.10 |     4.3 |
|   3 | codex  |        4 |   1 |        8 |   2 |   5 |        8.3 |    0.3 |     3.8% | $0.28 |    $0.12 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |        8 |        8.4 |    0.4 |     8.2% |       – |
| all sources | Chao2     |         9 |        8 |        3.0 |    0.4 |     8.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                                                                       | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Standalone fold loses a channel literally named __proto__                              | src/engine/fold/stack.ts:25 (fold)                                                          |     – |     0 | low      |
| D2  | Standalone fold treats inherited properties in a partial delta as contributions        | src/engine/fold/stack.ts:33 (fold)                                                          |     – |     0 | medium   |
| D3  | A standalone in-place fold can mutate a channel's class-instance rest.                 | src/engine/fold/stack.ts:25 (fold)                                                          |     – |     0 | medium   |
| D4  | A channel named __proto__ disappears from a blank pose                                 | src/engine/fold/blank.ts:24 (Pose)                                                          |     – |     0 | low      |
| D5  | A callable field in a plain-object rest makes pose creation throw                      | src/engine/fold/blank.ts:26 (blanks)                                                        |     – |     0 | medium   |
| D6  | Standalone fold silently treats a channel with a rest and no scale as a switch         | src/engine/fold/stack.ts:38 (fold)                                                          |     – |     0 | medium   |
| D7  | Standalone fold's type requires the last value even though it may be absent            | src/engine/fold/stack.ts:16 (fold)                                                          |     1 |     2 | medium   |
| D8  | A class instance nested inside a copied fold rest loses its methods                    | src/engine/fold/blank.ts:38 (checkFoldCopy)                                                 |     1 |     2 | medium   |
| D9  | Standalone fold's docs say rest-less channels are replaced, but they still merge       | src/engine/fold/stack.ts:10 (fold)                                                          |     – |     0 | low      |
| D10 | Blank poses call a rest's custom copy method with the wrong receiver                   | src/engine/fold/blank.ts:30 (blanks)                                                        |     – |     0 | medium   |
| D11 | Two laned replacement colors share one output array, so one overwrites the other       | src/engine/fold/blank.ts:50 (exclusiveArray), src/engine/fold/blank.ts:72 (createExclusive) |     – |     0 | medium   |
| D12 | Blank poses put the __proto__ channel ahead of kit channels declared before it         | src/engine/fold/blank.ts:29 (blanks)                                                        |     – |     0 | low      |
| D13 | Blank pose creation calls a custom channel copier with the wrong receiver              | src/engine/fold/blank.ts:31 (blanks)                                                        |     – |     0 | medium   |
| D14 | An owner's stateful weight keeps its future state after a mix seek back                | src/engine/fold/weigh.ts:156 (ownerBase)                                                    |     – |     0 | medium   |
| D15 | Motion history under an owner ignores rewinds inside the retained window               | src/engine/fold/weigh.ts:100 (leastSince)                                                   |     – |     0 | medium   |
| D16 | A nested probe of the same voice overwrites the outer callback's setting               | src/engine/fold/weigh.ts:33 (prime)                                                         |     – |     0 | medium   |
| D17 | An owner's level weight stays stale when the level changes between probes              | src/engine/fold/weigh.ts:138 (ownerBase)                                                    |     – |     0 | medium   |
| D18 | Probing into an array shared with a replacement channel can erase the patch's value.   | src/engine/fold/blank.ts:81 (createExclusive)                                               |     1 |     1 | medium   |
| D19 | An empty standalone fold creates a field the mix omits.                                | src/engine/fold/stack.ts:28 (fold)                                                          |     1 |     3 | medium   |
| D20 | Changing an unrelated input can advance a stateful owner twice in one frame.           | src/engine/fold/weigh.ts:169 (ownerBase)                                                    |     1 |     2 | medium   |
| D21 | Standalone fold accepts a five-component ink pose as a replacement contribution.       | src/engine/fold/stack.ts:43 (fold)                                                          |     2 |     2 | low      |
| D22 | Owner weight signals miss subject-scoped host values in a projection.                  | src/engine/fold/weigh.ts:178 (ownerBase)                                                    |     2 |     2 | medium   |
| D23 | A callable rest is reused without copying, allowing mutations to persist across folds. | src/engine/fold/blank.ts:42 (checkFold)                                                     |     3 |     1 | low      |
