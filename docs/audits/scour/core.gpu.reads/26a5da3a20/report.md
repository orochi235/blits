# core.gpu.reads: saturation

Repeated blind reviews of the area `core.gpu.reads` (2 files, 916 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.51. `skulkr ledger report core.gpu.reads` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   2 |        4 |   4 |   0 |          – |      – |        – | $0.55 |    $0.14 |     3.0 |
|   2 | codex  |        2 |   1 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.53 |    $0.21 |     3.2 |
|   3 | codex  |        2 |   1 |        7 |   6 |   1 |       12.0 |    5.0 |    64.3% | $0.49 |    $0.22 |     2.4 |
|   4 | codex  |        5 |   1 |        9 |   6 |   2 |       15.8 |    6.8 |    37.8% | $0.62 |    $0.24 |     3.7 |
|   5 | codex  |        1 |   1 |       10 |   7 |   2 |       19.8 |    9.8 |    43.8% | $0.69 |    $0.29 |     4.0 |
|   6 | codex  |        2 |   1 |       11 |   8 |   2 |       24.3 |   13.3 |    45.5% | $0.71 |    $0.33 |     3.8 |
|   7 | codex  |        2 |   1 |       12 |   9 |   2 |       29.4 |   17.4 |    46.6% | $0.42 |    $0.33 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        25 |       30 |        7.0 |   15.4 |    25.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                | where                                                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Dropping a subject leaves its GPU weight signal's elapsed step history in place                                                       | src/gpu/reads.ts:225 (Reads.readAlike)                                         |     – |     0 | medium   |
| D2  | Returning from CPU fallback gives weight signals a gap across frames the CPU already sampled                                          | src/gpu/reads.ts:181 (Reads.read)                                              |     – |     0 | medium   |
| D3  | Per-subject weight underflow discards a valid contribution before it can be scaled                                                    | src/gpu/reads.ts:59 (stored)                                                   |     – |     0 | low      |
| D4  | Unregistering every subject leaves retired voices held by the weight reader                                                           | src/gpu/reads.ts:142 (Reads.relist)                                            |     – |     0 | low      |
| D5  | Per-subject GPU weight reads start dt too early while a voice holds its first frame                                                   | src/gpu/reads.ts:44 (metAt)                                                    |     – |     0 | low      |
| D6  | GPU eligibility reads run state initializers and discard their results                                                                | src/gpu/reads.ts:88 (Reads.setting.keep)                                       |     – |     0 | medium   |
| D7  | Changing a level leaves an owner's children at the old weight for the rest of the frame                                               | src/gpu/weight.ts:38 (ownerRead)                                               |     – |     0 | medium   |
| D8  | A compile-only evaluation advances the weight signal's sample clock                                                                   | src/gpu/reads.ts:214 (Reads.read)                                              |     – |     0 | medium   |
| D9  | Falling back to CPU drops the weight signal's last GPU sample                                                                         | src/gpu/reads.ts:267 (Reads.readAlike)                                         |     – |     0 | medium   |
| D10 | Dropping a subject registered in several rows resets only one of those rows                                                           | src/gpu/reads.ts:170 (Reads.drop)                                              |     – |     0 | low      |
| D11 | Frames that never fold a voice still advance its weight signal's sample clock                                                         | src/gpu/reads.ts:267 (Reads.readAlike), src/gpu/reads.ts:344 (Reads.readApart) |     – |     0 | medium   |
| D12 | Finished voices can retain their GPU weight arrays while the scene is idle.                                                           | src/gpu/reads.ts:230 (Reads.read)                                              |     – |     0 | low      |
| D13 | Seeking backward across a drop loses the subject's pre-drop GPU weight clock.                                                         | src/gpu/reads.ts:171 (Reads.drop)                                              |     – |     0 | medium   |
| D14 | Registering a CPU-probed subject resets its GPU signal clock to the voice origin                                                      | src/gpu/reads.ts:220 (Reads.read)                                              |     – |     0 | medium   |
| D15 | A failed replacement kernel can pin the retired voices' signal records.                                                               | src/gpu/reads.ts:230 (Reads.read)                                              |     – |     0 | low      |
| D16 | After a seek back, an older CPU record replaces the GPU weight signal's clock                                                         | src/gpu/reads.ts:298 (Reads.resume)                                            |     – |     0 | medium   |
| D17 | Drop snapshots accumulate in memory when history is paged                                                                             | src/gpu/reads.ts:257 (Reads.read)                                              |     1 |     5 | medium   |
| D18 | Reusing a registered subject within one frame grows the GPU drop log by an entry per reuse                                            | src/gpu/reads.ts:191 (Reads.drop)                                              |     – |     0 | low      |
| D19 | Turning a held voice backward can leave its GPU weight signal counting from a future start                                            | src/gpu/reads.ts:385 (Reads.readApart)                                         |     – |     0 | medium   |
| D20 | Seeking back on a grid restores the GPU signal clock to an off-grid time                                                              | src/gpu/reads.ts:144 (Reads.follow)                                            |     4 |     1 | medium   |
| D21 | A transport seek listener can fold before GPU signal clocks rewind                                                                    | src/gpu/reads.ts:143 (Reads.follow)                                            |     1 |     2 | medium   |
| D22 | A CPU fallback immediately after a seek loses the GPU weight clock                                                                    | src/gpu/reads.ts:165 (Reads.back)                                              |     3 |     1 | medium   |
| D23 | Hosted shader patches run for subjects outside their target                                                                           | src/gpu/hosted.ts:165 (Hosted.values)                                          |     – |     0 | medium   |
| D24 | Hosted shader patches always read zero from setting.weight                                                                            | src/gpu/hosted.ts:158 (Hosted.values)                                          |     – |     0 | medium   |
| D25 | The stand-in evaluates shader patches at silent weights.                                                                              | src/gpu/hosted.ts:164 (Hosted.values)                                          |     – |     0 | medium   |
| D26 | The host runner cache grows across disposed mixes.                                                                                    | src/gpu/hosted.ts:39 (hostRunner)                                              |     – |     0 | low      |
| D27 | Hosted shader callbacks always receive zero for dt                                                                                    | src/gpu/hosted.ts:100 (Hosted.values)                                          |     – |     0 | medium   |
| D28 | Hosted rows survive an empty subject registration                                                                                     | src/gpu/hosted.ts:151 (Hosted.place)                                           |     – |     0 | low      |
| D29 | Refused hosted sampling still executes keep initializers                                                                              | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                    |     – |     0 | medium   |
| D30 | An empty vector channel makes compilation of unrelated GPU channels fail                                                              | src/gpu/hosted.ts:42 (hostRunner)                                              |     – |     0 | low      |
| D31 | A one-axis angle vector cannot be folded through the shader stand-in                                                                  | src/gpu/hosted.ts:187 (Hosted.values)                                          |     – |     0 | low      |
| D32 | The host runner passes shader callbacks a frame delta of zero                                                                         | src/gpu/hosted.ts:182 (Hosted.values)                                          |     – |     0 | medium   |
| D33 | Leaving out a channel named `constructor` can make the host refuse a hosted shader voice                                              | src/gpu/hosted.ts:185 (Hosted.values)                                          |     – |     0 | low      |
| D34 | A hosted shader runs its state initializers even when it refuses the voice                                                            | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                    |     – |     0 | medium   |
| D35 | Unregistering all subjects leaves the hosted frame's CPU arrays allocated                                                             | src/gpu/hosted.ts:151 (Hosted.place)                                           |     – |     0 | medium   |
| D36 | A hosted shader runs its state initializer before it refuses the sample                                                               | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                    |     – |     0 | medium   |
| D37 | Unregistering every subject leaves the previous hosted rows in place                                                                  | src/gpu/hosted.ts:151 (Hosted.place)                                           |     – |     0 | low      |
| D38 | Shader stand-ins always pass a zero sampling gap to their CPU callback                                                                | src/gpu/hosted.ts:182 (Hosted.values)                                          |     – |     0 | medium   |
| D39 | The dt passed to a hosted shader patch leaves out frames where the voice was probed at zero weight                                    | src/gpu/hosted.ts:176 (Hosted.values)                                          |     – |     0 | medium   |
| D40 | Hosted dt ignores recent CPU probes of a voice with shared records                                                                    | src/gpu/hosted.ts:186 (Hosted.values)                                          |     – |     0 | medium   |
| D41 | Seeking back across a drop cannot restore the hosted subject clock                                                                    | src/gpu/hosted.ts:252 (Hosted.drop)                                            |     – |     0 | medium   |
| D42 | CPU probes cannot inherit the sampling clock of a patch sampled on the stand-in, so a CPU probe after a hosted fold gets the wrong dt | src/gpu/hosted.ts:215 (Hosted.commit)                                          |     – |     0 | medium   |
| D43 | The hosted shader skips the subject-specific host lookup                                                                              | src/gpu/hosted.ts:167 (Hosted.values)                                          |     – |     0 | low      |
| D44 | Closing from a hosted shader callback leaves hosted rows retained                                                                     | src/gpu/hosted.ts:146 (Hosted.place)                                           |     – |     0 | low      |
| D45 | Seeking into the gap after a subject drop carries a GPU weight clock from the subject's next life                                     | src/gpu/reads.ts:153 (Reads.back)                                              |     1 |     1 | medium   |
| D46 | GPU reads count a skipped CPU lane fill as a sample, so the weight signal's clock resumes from a time that was never sampled          | src/gpu/reads.ts:385 (Reads.resume)                                            |     1 |     2 | medium   |
| D47 | Hosted runners generate invalid WGSL for channels whose names are escaped                                                             | src/gpu/hosted.ts:47 (hostRunner)                                              |     2 |     1 | medium   |
| D48 | The hosted stand-in cannot fold a shader whose JS callback returns a folded color pose                                                | src/gpu/hosted.ts:185 (Hosted.values)                                          |     3 |     1 | low      |
| D49 | A stand-in shader drops values inherited by its JS patch result                                                                       | src/gpu/hosted.ts:182 (Hosted.values)                                          |     4 |     1 | medium   |
| D50 | A second drop of a subject in the same tape frame keeps the first drop's reuse stamp instead of updating it                           | src/gpu/reads.ts:234 (Reads.drop)                                              |     5 |     1 | medium   |
| D51 | A hosted shader can throw after replacing its subject registration                                                                    | src/gpu/hosted.ts:175 (Hosted.values)                                          |     6 |     1 | medium   |
| D52 | A seek calls stagger for newly registered subjects before any fold                                                                    | src/gpu/reads.ts:174 (Reads.back)                                              |     7 |     1 | medium   |
| D53 | Values admission leaves out staggered fade curves                                                                                     | src/gpu/prepare.ts:46 (roomOf)                                                 |     – |     0 | medium   |
| D54 | Hosted channel masks can put the values binding over its limit                                                                        | src/gpu/prepare.ts:62 (prepare)                                                |     – |     0 | medium   |
| D55 | The host fallback allocates and samples rows before checking their size                                                               | src/gpu/prepare.ts:97 (prepare)                                                |     – |     0 | medium   |
| D56 | One refused hosted voice suppresses unrelated GPU channels                                                                            | src/gpu/prepare.ts:104 (prepare)                                               |     – |     0 | medium   |
| D57 | Motion mirror setup initializes subjects excluded by the voice.                                                                       | src/gpu/prepare.ts:71 (prepare)                                                |     – |     0 | medium   |
| D58 | A rejected stand-in can commit live motion changes                                                                                    | src/gpu/prepare.ts:85 (prepare)                                                |     – |     0 | medium   |
| D59 | A motion that reaches none of the registered subjects can overflow the dispatch stack                                                 | src/gpu/prepare.ts:107 (prepare)                                               |     – |     0 | high     |
| D60 | A staggered motion commits a future retarget while its arc still holds the first frame                                                | src/gpu/prepare.ts:98 (prepare)                                                |     – |     0 | medium   |
| D61 | A stand-in that gets rejected can still commit motion retargets                                                                       | src/gpu/prepare.ts:88 (prepare)                                                |     – |     0 | medium   |
| D62 | A staggered motion can consume a change while its arc still holds the first frame                                                     | src/gpu/prepare.ts:90 (prepare)                                                |     – |     0 | medium   |
| D63 | A fresh motion that targets none of the registered subjects makes prepare recurse until the stack overflows                           | src/gpu/prepare.ts:107 (prepare)                                               |     – |     0 | high     |
| D64 | A fold can commit a due motion retarget even though the subject upload after it fails                                                 | src/gpu/prepare.ts:161 (prepare, returned place callback)                      |     – |     0 | medium   |
| D65 | When prepare rejects a stand-in because its table does not fit, a narrower stand-in that would fit cannot fold                        | src/gpu/prepare.ts:158 (prepare)                                               |     – |     0 | medium   |
| D66 | A staggered incoming motion commits changes past its frozen first frame                                                               | src/gpu/prepare.ts:98 (prepare)                                                |     – |     0 | medium   |
| D67 | An unusable wide stand-in can throw before a viable narrow one is tried                                                               | src/gpu/prepare.ts:140 (prepare)                                               |     – |     0 | medium   |
| D68 | The native values budget rules out shaders whose hosted rows fit                                                                      | src/gpu/prepare.ts:52 (roomOf)                                                 |     – |     0 | low      |
| D69 | Closing during a due motion release can allocate GPU buffers after teardown                                                           | src/gpu/prepare.ts:174 (prepare's place callback)                              |     – |     0 | medium   |
| D70 | Stand-ins that cannot fit still call initializers for previously unseen motion subjects                                               | src/gpu/prepare.ts:90 (prepare)                                                |     – |     0 | medium   |
