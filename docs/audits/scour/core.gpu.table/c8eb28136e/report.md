# core.gpu.table: saturation

Repeated blind reviews of the area `core.gpu.table` (4 files, 768 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D20 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.30. `skulkr scour report core.gpu.table` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.39 |    $0.39 |     2.1 |
|   2 | codex  |        2 |   1 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.48 |    $0.43 |     2.8 |
|   3 | codex  |        3 |   2 |        4 |   3 |   0 |        6.0 |    2.0 |    33.3% | $0.41 |    $0.32 |     2.2 |
|   4 | codex  |        3 |   1 |        5 |   3 |   1 |        6.1 |    1.1 |    27.3% | $0.35 |    $0.33 |     1.9 |
|   5 | codex  |        3 |   0 |        5 |   2 |   1 |        5.4 |    0.4 |    13.3% | $0.35 |    $0.40 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       11 |       13.7 |    2.7 |    19.4% |       – |
| all sources | Chao2     |         8 |       11 |        5.0 |    2.7 |    19.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                                          | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Staggered fractional loops use the wrong pass before the end and the wrong phase at the end  | src/gpu/row-clock.ts:35 (rowClock)                                             |     – |     0 | medium   |
| D2  | Dropping a subject leaves its GPU weight signal's elapsed step history in place              | src/gpu/reads.ts:225 (Reads.readAlike)                                         |     – |     0 | medium   |
| D3  | Returning from CPU fallback gives weight signals a gap across frames the CPU already sampled | src/gpu/reads.ts:181 (Reads.read)                                              |     – |     0 | medium   |
| D4  | Per-subject weight underflow discards a valid contribution before it can be scaled           | src/gpu/reads.ts:59 (stored)                                                   |     – |     0 | low      |
| D5  | A staggered shader with infinite duration encodes a NaN clock                                | src/gpu/row-clock.ts:37 (rowClock)                                             |     – |     0 | low      |
| D6  | Unregistering every subject leaves retired voices held by the weight reader                  | src/gpu/reads.ts:142 (Reads.relist)                                            |     – |     0 | low      |
| D7  | Per-subject GPU weight reads start dt too early while a voice holds its first frame          | src/gpu/reads.ts:44 (metAt)                                                    |     – |     0 | low      |
| D8  | GPU eligibility reads run state initializers and discard their results                       | src/gpu/reads.ts:88 (Reads.setting.keep)                                       |     – |     0 | medium   |
| D9  | Changing a level leaves an owner's children at the old weight for the rest of the frame      | src/gpu/weight.ts:38 (ownerRead)                                               |     – |     0 | medium   |
| D10 | Long staggers can show a subject before its delay expires                                    | src/gpu/row-clock.ts:46 (rowClock)                                             |     – |     0 | low      |
| D11 | A compile-only evaluation advances the weight signal's sample clock                          | src/gpu/reads.ts:214 (Reads.read)                                              |     – |     0 | medium   |
| D12 | Falling back to CPU drops the weight signal's last GPU sample                                | src/gpu/reads.ts:267 (Reads.readAlike)                                         |     – |     0 | medium   |
| D13 | Dropping a subject registered in several rows resets only one of those rows                  | src/gpu/reads.ts:170 (Reads.drop)                                              |     – |     0 | low      |
| D14 | Frames that never fold a voice still advance its weight signal's sample clock                | src/gpu/reads.ts:267 (Reads.readAlike), src/gpu/reads.ts:344 (Reads.readApart) |     – |     0 | medium   |
| D15 | Finished voices can retain their GPU weight arrays while the scene is idle.                  | src/gpu/reads.ts:230 (Reads.read)                                              |     – |     0 | low      |
| D16 | Seeking backward across a drop loses the subject's pre-drop GPU weight clock.                | src/gpu/reads.ts:171 (Reads.drop)                                              |     – |     0 | medium   |
| D17 | Registering a CPU-probed subject resets its GPU signal clock to the voice origin             | src/gpu/reads.ts:220 (Reads.read)                                              |     – |     0 | medium   |
| D18 | A staggered row can assign an exact pass boundary to the preceding pass                      | src/gpu/row-clock.ts:49 (rowClock)                                             |     – |     0 | medium   |
| D19 | A failed replacement kernel can pin the retired voices' signal records.                      | src/gpu/reads.ts:230 (Reads.read)                                              |     – |     0 | low      |
| D20 | After a seek back, an older CPU record replaces the GPU weight signal's clock                | src/gpu/reads.ts:298 (Reads.resume)                                            |     1 |     5 | medium   |
| D21 | Drop snapshots accumulate in memory when history is paged                                    | src/gpu/reads.ts:257 (Reads.read)                                              |     2 |     2 | medium   |
| D22 | Reusing a registered subject within one frame grows the GPU drop log by an entry per reuse   | src/gpu/reads.ts:191 (Reads.drop)                                              |     3 |     1 | low      |
| D23 | A staggered loop can enter its next pass early on the GPU                                    | src/gpu/row-clock.ts:50 (rowClock)                                             |     3 |     3 | medium   |
| D24 | Turning a held voice backward can leave its GPU weight signal counting from a future start   | src/gpu/reads.ts:385 (Reads.readApart)                                         |     4 |     1 | medium   |
