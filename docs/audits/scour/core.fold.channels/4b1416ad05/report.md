# core.fold.channels: saturation

Repeated blind reviews of the area `core.fold.channels` (3 files, 813 lines) at the frozen commit
`4b1416ad05`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D50 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.29. `skulkr ledger report core.fold.channels` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   2 |        3 |   3 |   0 |          – |      – |        – | $0.42 |    $0.14 |     3.0 |
|   2 | codex  |        3 |   1 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.49 |    $0.18 |     3.1 |
|   3 | codex  |        3 |   1 |        6 |   4 |   2 |        8.7 |    2.7 |    33.3% | $0.35 |    $0.21 |     2.0 |
|   4 | codex  |        8 |   8 |       14 |  12 |   2 |       41.0 |   27.0 |    67.5% | $0.45 |    $0.12 |     3.0 |
|   5 | codex  |        5 |   1 |       15 |   9 |   6 |       20.4 |    5.4 |    32.1% | $0.57 |    $0.15 |     3.9 |
|   6 | codex  |        4 |   0 |       15 |   8 |   4 |       21.7 |    6.7 |    26.7% | $0.46 |    $0.18 |     2.8 |
|   7 | codex  |        5 |   0 |       15 |   8 |   2 |       28.7 |   13.7 |    24.6% | $0.46 |    $0.21 |     2.7 |
|   8 | codex  |        4 |   4 |       19 |  12 |   2 |       50.5 |   31.5 |    33.7% | $0.42 |    $0.19 |     2.5 |
|   9 | codex  |        4 |   2 |       21 |  12 |   4 |       37.0 |   16.0 |    29.1% | $0.39 |    $0.19 |     2.7 |
|  10 | codex  |        3 |   0 |       21 |  11 |   3 |       39.2 |   18.2 |    25.3% | $0.36 |    $0.21 |     2.1 |
|  11 | codex  |        6 |   4 |       25 |  15 |   2 |       76.1 |   51.1 |    31.1% | $0.52 |    $0.20 |     3.3 |
|  12 | codex  |        3 |   0 |       25 |  15 |   2 |       76.6 |   51.6 |    29.3% | $0.37 |    $0.21 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       10 |       26.8 |   16.8 |    32.3% |       – |
| all sources | Chao2     |        15 |       29 |       12.0 |   18.3 |    21.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                      | where                                                  | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | Standalone fold loses a channel literally named __proto__                                                                   | src/engine/fold/stack.ts:25 (fold)                     |     – |     0 | low      |
| D2  | Standalone fold treats inherited properties in a partial delta as contributions                                             | src/engine/fold/stack.ts:33 (fold)                     |     – |     0 | medium   |
| D3  | A standalone in-place fold can mutate a channel's class-instance rest.                                                      | src/engine/fold/stack.ts:25 (fold)                     |     – |     0 | medium   |
| D4  | Standalone fold silently treats a channel with a rest and no scale as a switch                                              | src/engine/fold/stack.ts:38 (fold)                     |     – |     0 | medium   |
| D5  | Standalone fold's type requires the last value even though it may be absent                                                 | src/engine/fold/stack.ts:16 (fold)                     |     1 |     1 | medium   |
| D6  | Standalone fold's docs say rest-less channels are replaced, but they still merge                                            | src/engine/fold/stack.ts:10 (fold)                     |     – |     0 | low      |
| D7  | An owner's stateful weight keeps its future state after a mix seek back                                                     | src/engine/fold/weigh.ts:156 (ownerBase)               |     – |     0 | medium   |
| D8  | Motion history under an owner ignores rewinds inside the retained window                                                    | src/engine/fold/weigh.ts:100 (leastSince)              |     – |     0 | medium   |
| D9  | A nested probe of the same voice overwrites the outer callback's setting                                                    | src/engine/fold/weigh.ts:33 (prime)                    |     – |     0 | medium   |
| D10 | An owner's level weight stays stale when the level changes between probes                                                   | src/engine/fold/weigh.ts:138 (ownerBase)               |     – |     0 | medium   |
| D11 | An empty standalone fold creates a field the mix omits.                                                                     | src/engine/fold/stack.ts:28 (fold)                     |     – |     0 | medium   |
| D12 | Changing an unrelated input can advance a stateful owner twice in one frame.                                                | src/engine/fold/weigh.ts:169 (ownerBase)               |     – |     0 | medium   |
| D13 | Standalone fold accepts a five-component ink pose as a replacement contribution.                                            | src/engine/fold/stack.ts:43 (fold)                     |     – |     0 | low      |
| D14 | Owner weight signals miss subject-scoped host values in a projection.                                                       | src/engine/fold/weigh.ts:178 (ownerBase)               |     – |     0 | medium   |
| D15 | A kit silently drops its non-enumerable own channels                                                                        | src/engine/fold/channels.ts:433 (namesOf)              |     – |     0 | low      |
| D16 | Numeric channel bounds can change without updating compatibility checks                                                     | src/engine/fold/channels.ts:274 (numberChannel)        |     – |     0 | low      |
| D17 | Keys use the original vector interpolation after the channel's lerp is replaced                                             | src/engine/fold/channels.ts:31 (lerpInto)              |     2 |     1 | medium   |
| D18 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.                                       | src/engine/fold/channels.ts:122 (stockFold)            |     – |     0 | low      |
| D19 | A stock vector remains eligible for GPU interpolation after one of its axes is given a custom lerp.                         | src/engine/fold/channels.ts:113 (numericOf)            |     – |     0 | medium   |
| D20 | Standalone fold shares nested arrays in replacement objects with the input delta.                                           | src/engine/fold/stack.ts:46 (fold)                     |     1 |     2 | medium   |
| D21 | A weight signal can reuse a stale input value reported before the subject's probe.                                          | src/engine/fold/weigh.ts:252 (base)                    |     1 |     1 | medium   |
| D22 | Standalone fold's return type requires a replacement field that the implementation can omit.                                | src/engine/fold/stack.ts:18 (fold)                     |     2 |     2 | medium   |
| D23 | A same-time owner weight refresh loses the frame's catch-up gap.                                                            | src/engine/fold/weigh.ts:181 (ownerBase)               |     3 |     1 | medium   |
| D24 | A nonnumeric mean can be constructed without the interpolation it requires                                                  | src/engine/fold/mean.ts:30 (mean)                      |     4 |     4 | medium   |
| D25 | A mean can omit a field the pose type says is required                                                                      | src/engine/fold/mean.ts:29 (mean)                      |     4 |     3 | medium   |
| D26 | A custom mean can return a shared interpolation buffer as the pose's own value                                              | src/engine/fold/mean.ts:86 (foldMean)                  |     4 |     4 | medium   |
| D27 | Replacing a mean's interpolation can turn averaging into last-writer wins                                                   | src/engine/fold/mean.ts:49 (isMean)                    |     4 |     3 | medium   |
| D28 | Reading an unprobed child can use an owner's old level after it changes                                                     | src/engine/fold/weigh.ts:368 (ownerBaseAhead)          |     4 |     4 | medium   |
| D29 | Retrying a patch after its sample throws loses the step's frame gap                                                         | src/engine/fold/weigh.ts:64 (prime)                    |     4 |     1 | medium   |
| D30 | A customized stock numeric channel still passes compatibility as the stock rule                                             | src/engine/fold/channels.ts:335 (numberChannel)        |     4 |     1 | medium   |
| D31 | Pull cannot write a fixed-width array from a custom mean                                                                    | src/engine/fold/mean.ts:34 (mean)                      |     4 |     1 | medium   |
| D32 | An early read overstates a subject fade started during fade-in                                                              | src/engine/fold/weigh.ts:356 (weightAhead)             |     5 |     1 | medium   |
| D33 | A foreign floating-point array can throw when its bounds have valid endpoints                                               | src/engine/fold/typed-bounds.ts:28 (fitting)           |     – |     0 | low      |
| D34 | Fade-at-rest treats different foreign DataViews as equal                                                                    | src/engine/fold/rest-equality.ts:5 (indexed)           |     – |     0 | low      |
| D35 | Copying a DataView rest makes its channel report movement with no voices                                                    | src/engine/fold/rest-equality.ts:27 (near)             |     – |     0 | medium   |
| D36 | Rest comparison ignores symbol-keyed channel fields, so differences in them go unnoticed                                    | src/engine/fold/rest-equality.ts:28 (near)             |     – |     0 | low      |
| D37 | A copied Date inside a resting value makes atRest return false                                                              | src/engine/fold/rest-equality.ts:27 (near)             |     – |     0 | medium   |
| D38 | Foreign floating-point typed arrays are clamped to integer endpoints                                                        | src/engine/fold/typed-bounds.ts:27 (fitting)           |     – |     0 | low      |
| D39 | Rest comparison ignores symbol-keyed fields of plain values                                                                 | src/engine/fold/rest-equality.ts:28 (near)             |     – |     0 | low      |
| D40 | Rest comparison treats distinct iframe DataViews as empty arrays                                                            | src/engine/fold/rest-equality.ts:5 (indexed)           |     – |     0 | low      |
| D41 | Seeking before a subject has taken any fixed steps invents reads at intervening syncs                                       | src/engine/fold/step-batches.ts:60 (batchEnds)         |     – |     0 | medium   |
| D42 | Capped history replays steps skipped before a callback threw                                                                | src/engine/fold/step-batches.ts:22 (noteBatch)         |     – |     0 | medium   |
| D43 | Capped batch history grows indefinitely when a sampler keeps throwing                                                       | src/engine/fold/step-batches.ts:26 (noteBatch)         |     – |     0 | low      |
| D44 | Paged seeks lose the capped batch boundaries needed to restore sparse probes                                                | src/engine/fold/step-batches.ts:27 (noteBatch)         |     – |     0 | medium   |
| D45 | A catch-up read loses its capped substeps once the underlying frame times expire                                            | src/engine/fold/step-batches.ts:23 (noteBatch)         |     – |     0 | medium   |
| D46 | A handle rebuild erases capped reads needed by earlier mix seeks                                                            | src/engine/fold/step-batches.ts:16 (noteBatch)         |     – |     0 | medium   |
| D47 | A spread copy of a vector mean loses its declared column width                                                              | src/engine/fold/mean.ts:52 (mean)                      |     8 |     4 | medium   |
| D48 | A stock compatibility label survives a change to the channel's rest, so a customized channel still passes as the stock rule | src/engine/fold/channels.ts:129 (currentKindRule)      |     8 |     1 | low      |
| D49 | Repeated partially successful steps can grow the batch log past the history window                                          | src/engine/fold/step-batches.ts:60 (beginBatches)      |     8 |     4 | medium   |
| D50 | A vector mean skips the channel copier for its interpolated result                                                          | src/engine/fold/mean.ts:102 (foldMean)                 |     8 |     5 | medium   |
| D51 | A mean can lose its first value before a second voice is folded                                                             | src/engine/fold/mean.ts:97 (foldMean)                  |     9 |     1 | medium   |
| D52 | A qualified scalar lane can keep using the old interpolation                                                                | src/engine/fold/channels.ts:163 (laneNumericOf)        |     9 |     1 | medium   |
| D53 | A mean can run its copy hook twice on the final object                                                                      | src/engine/fold/mean.ts:110 (foldMean)                 |    11 |     1 | low      |
| D54 | Paging drops a rebuild that starts in the same frame as its preceding snapshot                                              | src/engine/fold/step-batches.ts:136 (packBatchesAfter) |    11 |     1 | medium   |
| D55 | A negative-bounded max reports its upper bound for every contribution                                                       | src/engine/fold/channels.ts:446 (max)                  |    11 |     1 | medium   |
| D56 | Repeated handle scrubs grow the step journal throughout a pause                                                             | src/engine/fold/step-batches.ts:49 (beginBatches)      |    11 |     1 | medium   |
