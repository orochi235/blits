# core.types.mix: saturation

Repeated blind reviews of the area `core.types.mix` (4 files, 907 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.9%). The next defect should cost about $0.16. `skulkr scour report core.types.mix` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.36 |    $0.03 |     2.3 |
|   2 | codex  |       12 |   6 |       17 |  11 |   6 |       22.0 |    5.0 |    22.9% | $0.35 |    $0.04 |     2.1 |
|   3 | codex  |       12 |   4 |       21 |  10 |   8 |       25.2 |    4.2 |    15.9% | $0.28 |    $0.05 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       21 |       25.2 |    4.2 |    15.9% |       – |
| all sources | Chao2     |         3 |       21 |        3.0 |    4.2 |    15.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|---------------------------------------------|------:|------:|----------|
| D1  | Trace accepts numeric channel keys that its lookup rejects                                                      | src/types/trace.ts:65 (NumberChannel)       |     1 |     3 | low      |
| D2  | Exact trace documentation gives the wrong overlap limit                                                         | src/types/mix.ts:328 (Mix.trace)            |     1 |     1 | low      |
| D3  | Approximate trace documentation promises uniform point spacing                                                  | src/types/trace.ts:50 (Run.exact)           |     1 |     2 | low      |
| D4  | Channel permits an additive rest without the scaling operation the mix requires                                 | src/types/channel.ts:29 (Channel.scale)     |     1 |     1 | medium   |
| D5  | Empty pose is typed as if its channel values were already initialized                                           | src/types/mix.ts:281 (Mix.pose)             |     1 |     2 | medium   |
| D6  | Probe promises a required value on channels that can be absent                                                  | src/types/mix.ts:272 (Mix.probe)            |     1 |     2 | medium   |
| D7  | Subject callbacks receive never even when the caller specifies a subject type                                   | src/types/mix.ts:73 (MixOptions.keyOf)      |     1 |     1 | medium   |
| D8  | Horizon documentation promises seeks when history has no tape                                                   | src/types/mix.ts:368 (Mix.horizon)          |     1 |     3 | medium   |
| D9  | Sync documentation tells hosts to expect a throw for a clock reset                                              | src/types/mix.ts:211 (Mix.sync)             |     1 |     3 | medium   |
| D10 | Drop documentation promises release while pull still retains the subject                                        | src/types/mix.ts:490 (Mix.drop)             |     1 |     2 | medium   |
| D11 | A symbol-keyed kit passes type checking but its channel is never folded                                         | src/types/channel.ts:52 (Kit)               |     1 |     2 | low      |
| D12 | The trace grid limit is documented in points but enforced in intervals.                                         | src/types/trace.ts:9 (TraceOptions.grid)    |     2 |     1 | low      |
| D13 | Transport.marks still lists announcements owned by a dropped mix.                                               | src/types/transport.ts:93 (Transport.marks) |     2 |     2 | medium   |
| D14 | Mix.blend accepts replaces in its type even though every call that supplies it throws.                          | src/types/mix.ts:168 (Mix.blend)            |     2 |     1 | low      |
| D15 | Mix.pull promises support for arbitrary numeric-array channels but assumes registered widths.                   | src/types/mix.ts:143 (Columns)              |     2 |     2 | medium   |
| D16 | Mix.trace documentation incorrectly rules out exact fades and rate ramps that the implementation can represent. | src/types/mix.ts:320 (Mix.trace)            |     2 |     2 | low      |
| D17 | Mix.seek documentation incorrectly says rate writes cut the recorded future.                                    | src/types/mix.ts:350 (Mix.seek)             |     2 |     1 | medium   |
| D18 | An exact trace can omit a jump at the end of its window                                                         | src/types/trace.ts:47 (Run.exact)           |     3 |     1 | medium   |
| D19 | A negative rate on a sleeping mix throws during sync instead of assignment                                      | src/types/mix.ts:222 (Mix.rate)             |     3 |     1 | medium   |
| D20 | In-place fold can mutate a nested array rest                                                                    | src/types/channel.ts:33 (Channel.fold)      |     3 |     1 | medium   |
| D21 | Exact traces erase small jumps inside the window                                                                | src/types/trace.ts:47 (Run.exact)           |     3 |     1 | low      |
