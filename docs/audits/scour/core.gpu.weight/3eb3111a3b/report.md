# core.gpu.weight: saturation

Repeated blind reviews of the area `core.gpu.weight` (6 files, 920 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.26. `skulkr scour report core.gpu.weight` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.39 |    $0.08 |     3.1 |
|   2 | codex  |        5 |   2 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.46 |    $0.12 |     3.2 |
|   3 | codex  |        6 |   2 |        9 |   4 |   3 |       10.8 |    1.8 |    14.3% | $0.52 |    $0.15 |     6.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |       22 |       29.7 |    7.7 |    23.1% |       – |
| all sources | Chao2     |         9 |       22 |        3.0 |    7.7 |    23.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                                          | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Staggered fractional loops use the wrong pass before the end and the wrong phase at the end  | src/gpu/row-clock.ts:35 (rowClock)                                             |     – |     0 | medium   |
| D2  | Dropping a subject leaves its GPU weight signal's elapsed step history in place              | src/gpu/reads.ts:225 (Reads.readAlike)                                         |     – |     0 | medium   |
| D3  | Returning from CPU fallback gives weight signals a gap across frames the CPU already sampled | src/gpu/reads.ts:181 (Reads.read)                                              |     1 |     2 | medium   |
| D4  | Per-subject weight underflow discards a valid contribution before it can be scaled           | src/gpu/reads.ts:59 (stored)                                                   |     – |     0 | low      |
| D5  | A staggered shader with infinite duration encodes a NaN clock                                | src/gpu/row-clock.ts:37 (rowClock)                                             |     – |     0 | low      |
| D6  | Unregistering every subject leaves retired voices held by the weight reader                  | src/gpu/reads.ts:142 (Reads.relist)                                            |     – |     0 | low      |
| D7  | Per-subject GPU weight reads start dt too early while a voice holds its first frame          | src/gpu/reads.ts:44 (metAt)                                                    |     – |     0 | low      |
| D8  | GPU eligibility reads run state initializers and discard their results                       | src/gpu/reads.ts:88 (Reads.setting.keep)                                       |     – |     0 | medium   |
| D9  | Changing a level leaves an owner's children at the old weight for the rest of the frame      | src/gpu/weight.ts:38 (ownerRead)                                               |     – |     0 | medium   |
| D10 | Long staggers can show a subject before its delay expires                                    | src/gpu/row-clock.ts:46 (rowClock)                                             |     – |     0 | low      |
| D11 | A voice's first warning suppresses later warnings about different CPU fallback reasons.      | src/gpu/reasons.ts:38 (Reasons.note)                                           |     – |     0 | low      |
| D12 | GPU reasons list channels that the GPU is still folding                                      | src/gpu/reasons.ts:30 (Reasons.note)                                           |     – |     0 | medium   |
| D13 | A compile-only evaluation advances the weight signal's sample clock                          | src/gpu/reads.ts:214 (Reads.read)                                              |     – |     0 | medium   |
| D14 | Falling back to CPU drops the weight signal's last GPU sample                                | src/gpu/reads.ts:267 (Reads.readAlike)                                         |     – |     0 | medium   |
| D15 | Dropping a subject registered in several rows resets only one of those rows                  | src/gpu/reads.ts:170 (Reads.drop)                                              |     – |     0 | low      |
| D16 | Frames that never fold a voice still advance its weight signal's sample clock                | src/gpu/reads.ts:267 (Reads.readAlike), src/gpu/reads.ts:344 (Reads.readApart) |     – |     0 | medium   |
| D17 | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects     | src/gpu/met.ts:60 (Met.clear)                                                  |     – |     0 | medium   |
| D18 | A fully faded-out subject still has a motion clock from its old GPU fold                     | src/gpu/met.ts:32 (Met constructor)                                            |     – |     0 | medium   |
| D19 | A subject's positive weight can keep a motion change pending on the GPU.                     | src/gpu/unread.ts:38 (unreadOf)                                                |     – |     0 | low      |
| D20 | Seeking backward can retain GPU-only subject meetings and drops from the future.             | src/gpu/met.ts:33 (Met constructor unheld hook)                                |     – |     0 | medium   |
| D21 | Motion changes can commit at a weight that the GPU rounds to zero                            | src/gpu/unread.ts:38 (unreadOf)                                                |     – |     0 | low      |
| D22 | A seek landing between two folds erases the earlier GPU meeting                              | src/gpu/met.ts:64 (Met constructor seek listener)                              |     – |     0 | medium   |
| D23 | A seek landing between two drops brings back a subject the earlier drop released             | src/gpu/met.ts:61 (Met constructor seek listener)                              |     – |     0 | medium   |
| D24 | Finished voices can retain their GPU weight arrays while the scene is idle.                  | src/gpu/reads.ts:230 (Reads.read)                                              |     1 |     1 | low      |
| D25 | Paged histories retain a meeting in memory for every fold.                                   | src/gpu/met.ts:119 (Met.mark)                                                  |     1 |     3 | medium   |
| D26 | An existing CPU record misses later GPU samples when a channel falls back.                   | src/gpu/met.ts:73 (Met.sample hook)                                            |     1 |     3 | medium   |
| D27 | Seeking backward across a drop loses the subject's pre-drop GPU weight clock.                | src/gpu/reads.ts:171 (Reads.drop)                                              |     1 |     2 | medium   |
| D28 | Registering a CPU-probed subject resets its GPU signal clock to the voice origin             | src/gpu/reads.ts:220 (Reads.read)                                              |     2 |     2 | medium   |
| D29 | A staggered row can assign an exact pass boundary to the preceding pass                      | src/gpu/row-clock.ts:49 (rowClock)                                             |     2 |     1 | medium   |
| D30 | Closing the GPU side leaves meeting histories attached to live voices.                       | src/gpu/met.ts:141 (Met.close)                                                 |     3 |     1 | low      |
| D31 | A failed replacement kernel can pin the retired voices' signal records.                      | src/gpu/reads.ts:230 (Reads.read)                                              |     3 |     1 | low      |
