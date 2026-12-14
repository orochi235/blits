# core.fold.channels: saturation

Repeated blind reviews of the area `core.fold.channels` (3 files, 813 lines) at the frozen commit
`4b1416ad05`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.34). The next defect should cost about $2.31. `skulkr scour report core.fold.channels` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   2 |        3 |   3 |   0 |          – |      – |        – | $0.42 |    $0.14 |     3.0 |
|   2 | codex  |        3 |   1 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.49 |    $0.18 |     3.1 |
|   3 | codex  |        3 |   1 |        6 |   3 |   3 |        7.0 |    1.0 |    16.7% | $0.35 |    $0.21 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       10 |       10.3 |    0.3 |     4.5% |       – |
| all sources | Chao2     |         6 |       10 |        3.0 |    0.3 |     4.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Standalone fold loses a channel literally named __proto__                                           | src/engine/fold/stack.ts:25 (fold)              |     – |     0 | low      |
| D2  | Standalone fold treats inherited properties in a partial delta as contributions                     | src/engine/fold/stack.ts:33 (fold)              |     – |     0 | medium   |
| D3  | A standalone in-place fold can mutate a channel's class-instance rest.                              | src/engine/fold/stack.ts:25 (fold)              |     – |     0 | medium   |
| D4  | Standalone fold silently treats a channel with a rest and no scale as a switch                      | src/engine/fold/stack.ts:38 (fold)              |     – |     0 | medium   |
| D5  | Standalone fold's type requires the last value even though it may be absent                         | src/engine/fold/stack.ts:16 (fold)              |     1 |     1 | medium   |
| D6  | Standalone fold's docs say rest-less channels are replaced, but they still merge                    | src/engine/fold/stack.ts:10 (fold)              |     – |     0 | low      |
| D7  | An owner's stateful weight keeps its future state after a mix seek back                             | src/engine/fold/weigh.ts:156 (ownerBase)        |     – |     0 | medium   |
| D8  | Motion history under an owner ignores rewinds inside the retained window                            | src/engine/fold/weigh.ts:100 (leastSince)       |     – |     0 | medium   |
| D9  | A nested probe of the same voice overwrites the outer callback's setting                            | src/engine/fold/weigh.ts:33 (prime)             |     – |     0 | medium   |
| D10 | An owner's level weight stays stale when the level changes between probes                           | src/engine/fold/weigh.ts:138 (ownerBase)        |     – |     0 | medium   |
| D11 | An empty standalone fold creates a field the mix omits.                                             | src/engine/fold/stack.ts:28 (fold)              |     – |     0 | medium   |
| D12 | Changing an unrelated input can advance a stateful owner twice in one frame.                        | src/engine/fold/weigh.ts:169 (ownerBase)        |     – |     0 | medium   |
| D13 | Standalone fold accepts a five-component ink pose as a replacement contribution.                    | src/engine/fold/stack.ts:43 (fold)              |     – |     0 | low      |
| D14 | Owner weight signals miss subject-scoped host values in a projection.                               | src/engine/fold/weigh.ts:178 (ownerBase)        |     – |     0 | medium   |
| D15 | A kit silently drops its non-enumerable own channels                                                | src/engine/fold/channels.ts:433 (namesOf)       |     – |     0 | low      |
| D16 | Numeric channel bounds can change without updating compatibility checks                             | src/engine/fold/channels.ts:274 (numberChannel) |     – |     0 | low      |
| D17 | Keys use the original vector interpolation after the channel's lerp is replaced                     | src/engine/fold/channels.ts:31 (lerpInto)       |     2 |     2 | medium   |
| D18 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.               | src/engine/fold/channels.ts:122 (stockFold)     |     – |     0 | low      |
| D19 | A stock vector remains eligible for GPU interpolation after one of its axes is given a custom lerp. | src/engine/fold/channels.ts:113 (numericOf)     |     – |     0 | medium   |
| D20 | Standalone fold shares nested arrays in replacement objects with the input delta.                   | src/engine/fold/stack.ts:46 (fold)              |     1 |     2 | medium   |
| D21 | A weight signal can reuse a stale input value reported before the subject's probe.                  | src/engine/fold/weigh.ts:252 (base)             |     1 |     1 | medium   |
| D22 | Standalone fold's return type requires a replacement field that the implementation can omit.        | src/engine/fold/stack.ts:18 (fold)              |     2 |     2 | medium   |
| D23 | A same-time owner weight refresh loses the frame's catch-up gap.                                    | src/engine/fold/weigh.ts:181 (ownerBase)        |     3 |     1 | medium   |
