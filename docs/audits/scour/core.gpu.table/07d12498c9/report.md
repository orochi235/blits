# core.gpu.table: saturation

Repeated blind reviews of the area `core.gpu.table` (6 files, 812 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (11.0%). The next defect should cost about $0.42. `skulkr scour report core.gpu.table` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.34 |    $0.05 |     2.6 |
|   2 | codex  |        8 |   4 |       11 |   8 |   3 |       16.3 |    5.3 |    32.7% | $0.30 |    $0.06 |    10.8 |
|   3 | codex  |        5 |   1 |       12 |   5 |   7 |       13.2 |    1.2 |    11.0% | $0.33 |    $0.08 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       12 |       13.2 |    1.2 |    11.0% |       – |
| all sources | Chao2     |         3 |       12 |        3.0 |    1.2 |    11.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|------------------------------------------|------:|------:|----------|
| D1  | Staggered fractional loops use the wrong pass before the end and the wrong phase at the end  | src/gpu/row-clock.ts:35 (rowClock)       |     1 |     2 | medium   |
| D2  | Dropping a subject leaves its GPU weight signal's elapsed step history in place              | src/gpu/reads.ts:225 (Reads.readAlike)   |     1 |     2 | medium   |
| D3  | Returning from CPU fallback gives weight signals a gap across frames the CPU already sampled | src/gpu/reads.ts:181 (Reads.read)        |     1 |     2 | medium   |
| D4  | Per-subject weight underflow discards a valid contribution before it can be scaled           | src/gpu/reads.ts:59 (stored)             |     1 |     2 | low      |
| D5  | A staggered shader with infinite duration encodes a NaN clock                                | src/gpu/row-clock.ts:37 (rowClock)       |     1 |     1 | low      |
| D6  | Fade curves can push the values buffer over its storage binding limit                        | src/gpu/submit.ts:42 (submit)            |     1 |     1 | medium   |
| D7  | Unregistering every subject leaves retired voices held by the weight reader                  | src/gpu/reads.ts:142 (Reads.relist)      |     1 |     1 | low      |
| D8  | Per-subject GPU weight reads start dt too early while a voice holds its first frame          | src/gpu/reads.ts:44 (metAt)              |     2 |     1 | low      |
| D9  | GPU eligibility reads run state initializers and discard their results                       | src/gpu/reads.ts:88 (Reads.setting.keep) |     2 |     2 | medium   |
| D10 | Changing a level leaves an owner's children at the old weight for the rest of the frame      | src/gpu/weight.ts:38 (ownerRead)         |     2 |     2 | medium   |
| D11 | Missing subject fields can upload NaN instead of the default zero                            | src/gpu/buffers.ts:57 (Buffers.subjects) |     2 |     2 | low      |
| D12 | Long staggers can show a subject before its delay expires                                    | src/gpu/row-clock.ts:46 (rowClock)       |     3 |     1 | low      |
