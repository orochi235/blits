# core.gpu.answers: saturation

Repeated blind reviews of the area `core.gpu.answers` (4 files, 549 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D93 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.57. `skulkr ledger report core.gpu.answers` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.32 |    $0.05 |     1.8 |
|   2 | codex  |       10 |   4 |       11 |   5 |   6 |       12.0 |    1.0 |     8.7% | $0.32 |    $0.06 |     2.0 |
|   3 | codex  |        9 |   4 |       15 |   9 |   2 |       28.5 |   13.5 |    29.5% | $0.24 |    $0.06 |     1.7 |
|   4 | codex  |        8 |   6 |       20 |  13 |   3 |       41.1 |   21.1 |    36.3% | $0.55 |    $0.07 |     3.2 |
|   5 | codex  |        5 |   0 |       20 |  10 |   6 |       26.7 |    6.7 |    22.6% | $0.49 |    $0.10 |     2.1 |
|   6 | codex  |        7 |   1 |       21 |   9 |   5 |       27.8 |    6.8 |    18.4% | $0.54 |    $0.12 |     3.8 |
|   7 | codex  |        7 |   6 |       27 |  15 |   5 |       46.3 |   19.3 |    29.3% | $0.58 |    $0.11 |     3.1 |
|   8 | codex  |        5 |   5 |       32 |  20 |   5 |       67.0 |   35.0 |    36.6% | $0.43 |    $0.11 |     3.0 |
|   9 | codex  |        5 |   2 |       34 |  19 |   8 |       54.1 |   20.1 |    30.7% | $0.45 |    $0.12 |     4.5 |
|  10 | codex  |        5 |   2 |       36 |  19 |   9 |       54.0 |   18.1 |    28.2% | $0.48 |    $0.12 |     3.6 |
|  11 | codex  |        4 |   4 |       40 |  23 |   9 |       66.7 |   26.7 |    32.8% | $0.75 |    $0.13 |     4.4 |
|  12 | codex  |        6 |   3 |       43 |  23 |  12 |       63.2 |   20.2 |    29.6% | $0.44 |    $0.13 |     2.8 |
|  13 | codex  |        3 |   1 |       44 |  23 |  12 |       64.3 |   20.3 |    28.6% | $0.45 |    $0.14 |     2.7 |
|  14 | codex  |        4 |   1 |       45 |  24 |  10 |       71.7 |   26.7 |    28.9% | $0.57 |    $0.15 |     3.4 |
|  15 | codex  |        3 |   0 |       45 |  24 |   9 |       74.9 |   29.9 |    28.1% | $0.59 |    $0.16 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       17.0 |    8.0 |    22.2% |       – |
| all sources | Chao2     |        15 |       45 |       15.0 |   29.9 |    28.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                                                | where                                                                           | first | codex | severity |
|------|---------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------|------:|------:|----------|
| D1   | A CPU probe after a drop can restore the GPU's discarded target answer                                                                | src/gpu/answers.ts:73 (Answers.forget)                                          |     1 |     3 | medium   |
| D2   | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                                              | src/gpu/met.ts:60 (Met.clear)                                                   |     1 |     3 | medium   |
| D3   | A fully faded-out subject still has a motion clock from its old GPU fold                                                              | src/gpu/met.ts:32 (Met constructor)                                             |     1 |     2 | medium   |
| D4   | Fade-to-rest voices can remain active indefinitely on a GPU-only read path                                                            | src/gpu/eligible.ts:73 (why)                                                    |     1 |     2 | medium   |
| D5   | A role with two opposite angles can fold 180 degrees away from the CPU result                                                         | src/gpu/eligible.ts:180 (meanTurns)                                             |     1 |     3 | medium   |
| D6   | A role can fold at the wrong position when its first member writes another channel                                                    | src/gpu/eligible.ts:146 (eligibility)                                           |     1 |     2 | medium   |
| D7   | GPU device loss leaves CPU target and stagger hooks attached                                                                          | src/gpu/answers.ts:88 (Answers.of)                                              |     1 |     3 | medium   |
| D8   | A subject's positive weight can keep a motion change pending on the GPU.                                                              | src/gpu/unread.ts:38 (unreadOf)                                                 |     2 |     1 | low      |
| D9   | Seeking backward can leave the GPU using target membership from after a drop.                                                         | src/gpu/answers.ts:157 (Answers.unnamed)                                        |     2 |     1 | medium   |
| D10  | Seeking backward can retain GPU-only subject meetings and drops from the future.                                                      | src/gpu/met.ts:33 (Met constructor unheld hook)                                 |     2 |     1 | medium   |
| D11  | Inspecting GPU channels can lock in target answers for a voice that stays on the CPU.                                                 | src/gpu/eligible.ts:100 (why)                                                   |     2 |     1 | medium   |
| D12  | Filtering out a CPU-only role member can reorder GPU layers                                                                           | src/gpu/eligible.ts:150 (eligibility)                                           |     3 |     1 | medium   |
| D13  | Buffer accounting rejects unrelated channels using space already freed                                                                | src/gpu/eligible.ts:208 (within)                                                |     3 |     1 | low      |
| D14  | Finite JavaScript delays can become infinite GPU delays                                                                               | src/gpu/eligible.ts:101 (why)                                                   |     3 |     1 | low      |
| D15  | Motion changes can commit at a weight that the GPU rounds to zero                                                                     | src/gpu/unread.ts:38 (unreadOf)                                                 |     3 |     1 | low      |
| D16  | An uncommitted GPU answer survives a CPU meeting that contradicts it                                                                  | src/gpu/answers.ts:95 (Answers.of)                                              |     4 |     3 | medium   |
| D17  | A seek landing between two folds erases the earlier GPU meeting                                                                       | src/gpu/met.ts:64 (Met constructor seek listener)                               |     4 |     3 | medium   |
| D18  | Registering one subject repeatedly can give its rows different stagger delays                                                         | src/gpu/answers.ts:174 (Answers.answer)                                         |     4 |     4 | medium   |
| D19  | A seek landing between two drops brings back a subject the earlier drop released                                                      | src/gpu/met.ts:61 (Met constructor seek listener)                               |     4 |     2 | medium   |
| D20  | GPU subject rows leave a zero-weight spring's clock unstarted                                                                         | src/gpu/eligible.ts:53 (idle)                                                   |     4 |     3 | medium   |
| D21  | Dropping one subject makes a CPU probe forget a different subject's GPU answer                                                        | src/gpu/answers.ts:81 (Answers.forget)                                          |     4 |     2 | medium   |
| D22  | Unregistering the last subjects leaves their old row map referenced by live voices, so it is never released                           | src/gpu/answers.ts:53 (Answers.register)                                        |     6 |     1 | medium   |
| D23  | Small subject lists leave most subjects out of the twin check                                                                         | src/gpu/twins.ts:28 (sample)                                                    |     – |     0 | medium   |
| D24  | The twin check misses non-finite disagreements                                                                                        | src/gpu/twins.ts:53 (compare)                                                   |     – |     0 | medium   |
| D25  | Twin checks conflate discrepancies from different runners                                                                             | src/gpu/twins.ts:41 (compare)                                                   |     – |     0 | medium   |
| D26  | A refused twin map permanently consumes the runner's check                                                                            | src/gpu/twins.ts:87 (Twins.after)                                               |     – |     0 | low      |
| D27  | Development twin sampling runs unrelated CPU patch side effects.                                                                      | src/gpu/twins.ts:35 (sample)                                                    |     – |     0 | medium   |
| D28  | Twin checks leave their staging buffers alive after close                                                                             | src/gpu/twins.ts:78 (compare)                                                   |     – |     0 | medium   |
| D29  | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                                    | src/gpu/twins.ts:128 (Twins.after)                                              |     – |     0 | low      |
| D30  | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked                    | src/gpu/twins.ts:126 (Twins.after)                                              |     – |     0 | medium   |
| D31  | The twin check falsely warns when f32 timing crosses a supported discontinuity.                                                       | src/gpu/twins.ts:60 (differs)                                                   |     – |     0 | low      |
| D32  | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped                            | src/gpu/twins.ts:173 (Twins.after)                                              |     – |     0 | low      |
| D33  | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                                              | src/gpu/met.ts:60 (Met.clear)                                                   |     – |     0 | medium   |
| D34  | A fully faded-out subject still has a motion clock from its old GPU fold                                                              | src/gpu/met.ts:32 (Met constructor)                                             |     – |     0 | medium   |
| D35  | A subject's positive weight can keep a motion change pending on the GPU.                                                              | src/gpu/unread.ts:38 (unreadOf)                                                 |     – |     0 | low      |
| D36  | Seeking backward can retain GPU-only subject meetings and drops from the future.                                                      | src/gpu/met.ts:33 (Met constructor unheld hook)                                 |     – |     0 | medium   |
| D37  | Motion changes can commit at a weight that the GPU rounds to zero                                                                     | src/gpu/unread.ts:38 (unreadOf)                                                 |     – |     0 | low      |
| D38  | A seek landing between two folds erases the earlier GPU meeting                                                                       | src/gpu/met.ts:64 (Met constructor seek listener)                               |     – |     0 | medium   |
| D39  | A seek landing between two drops brings back a subject the earlier drop released                                                      | src/gpu/met.ts:61 (Met constructor seek listener)                               |     – |     0 | medium   |
| D40  | Paged histories retain a meeting in memory for every fold.                                                                            | src/gpu/met.ts:119 (Met.mark)                                                   |     – |     0 | medium   |
| D41  | An existing CPU record misses later GPU samples when a channel falls back.                                                            | src/gpu/met.ts:73 (Met.sample hook)                                             |     – |     0 | medium   |
| D42  | Closing the GPU side leaves meeting histories attached to live voices.                                                                | src/gpu/met.ts:141 (Met.close)                                                  |     – |     0 | low      |
| D43  | A first GPU fold can override a CPU meeting made inside its callback                                                                  | src/gpu/answers.ts:289 (Answers.unnamed)                                        |     7 |     1 | medium   |
| D44  | Seeking back before a drop can keep the replacement GPU target answer                                                                 | src/gpu/answers.ts:287 (Answers.unnamed)                                        |     7 |     1 | medium   |
| D45  | Re-registering a subject can override its CPU meeting with an old GPU answer                                                          | src/gpu/answers.ts:280 (Answers.unnamed)                                        |     7 |     1 | medium   |
| D46  | Seeking past a cue leaves a parked voice's GPU answer hook attached                                                                   | src/gpu/answers.ts:139 (Answers.detach)                                         |     7 |     1 | medium   |
| D47  | Zero weight bypasses the GPU refusal for a finite unnamed stagger                                                                     | src/gpu/eligible.ts:55 (idle)                                                   |     7 |     1 | medium   |
| D48  | Paged history leaves GPU drop and meeting history in memory                                                                           | src/gpu/met.ts:139 (Met.first)                                                  |     7 |     1 | medium   |
| D49  | Re-registering a dropped subject loses the target answer that a seek should restore                                                   | src/gpu/answers.ts:169 (Answers.register)                                       |     8 |     3 | medium   |
| D50  | A long-lived GPU voice retains every dropped primitive subject ID in its answer metadata                                              | src/gpu/answers.ts:232 (Answers.keepPast)                                       |     8 |     2 | medium   |
| D51  | A later voice's callback can invalidate an earlier voice's answer for the current fold                                                | src/gpu/answers.ts:270 (Answers.of)                                             |     8 |     2 | medium   |
| D52  | A CPU meeting can overwrite a GPU target answer that an older frame still needs                                                       | src/gpu/answers.ts:325 (Answers.install)                                        |     8 |     1 | medium   |
| D53  | A zero-duration staggered shader can be refused for a pass index that is always zero                                                  | src/gpu/eligible.ts:174 (why)                                                   |     8 |     2 | low      |
| D54  | Opposite angles from shader patches bypass the role's weight-tie check                                                                | src/gpu/eligible.ts:337 (meetingsOf)                                            |     9 |     1 | medium   |
| D55  | Seeking back before a voice's first GPU target answer keeps that future answer                                                        | src/gpu/answers.ts:186 (Answers.back), src/gpu/answers.ts:445 (Answers.unnamed) |     9 |     2 | medium   |
| D56  | The first successful GPU fold can use a target answer from before compilation                                                         | src/gpu/answers.ts:271 (Answers.of)                                             |    10 |     1 | medium   |
| D57  | A CPU meeting during GPU preparation can leave the submitted reach mask stale                                                         | src/gpu/answers.ts:328 (Answers.install)                                        |    10 |     1 | medium   |
| D58  | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                                              | src/gpu/met.ts:60 (Met.clear)                                                   |     – |     0 | medium   |
| D59  | A fully faded-out subject still has a motion clock from its old GPU fold                                                              | src/gpu/met.ts:32 (Met constructor)                                             |     – |     0 | medium   |
| D60  | A subject's positive weight can keep a motion change pending on the GPU.                                                              | src/gpu/unread.ts:38 (unreadOf)                                                 |     – |     0 | low      |
| D61  | Seeking backward can retain GPU-only subject meetings and drops from the future.                                                      | src/gpu/met.ts:33 (Met constructor unheld hook)                                 |     – |     0 | medium   |
| D62  | Motion changes can commit at a weight that the GPU rounds to zero                                                                     | src/gpu/unread.ts:38 (unreadOf)                                                 |     – |     0 | low      |
| D63  | A seek landing between two folds erases the earlier GPU meeting                                                                       | src/gpu/met.ts:64 (Met constructor seek listener)                               |     – |     0 | medium   |
| D64  | A seek landing between two drops brings back a subject the earlier drop released                                                      | src/gpu/met.ts:61 (Met constructor seek listener)                               |     – |     0 | medium   |
| D65  | Paged histories retain a meeting in memory for every fold.                                                                            | src/gpu/met.ts:119 (Met.mark)                                                   |     – |     0 | medium   |
| D66  | An existing CPU record misses later GPU samples when a channel falls back.                                                            | src/gpu/met.ts:73 (Met.sample hook)                                             |     – |     0 | medium   |
| D67  | Closing the GPU side leaves meeting histories attached to live voices.                                                                | src/gpu/met.ts:141 (Met.close)                                                  |     – |     0 | low      |
| D68  | A paged GPU mix keeps every drop and refold of a registered subject in memory                                                         | src/gpu/met.ts:90 (Met drop hook)                                               |     – |     0 | medium   |
| D69  | A same-frame refold can erase earlier paged GPU meetings                                                                              | src/gpu/met.ts:20 (keep)                                                        |     – |     0 | medium   |
| D70  | Hosted shader patches run for subjects outside their target                                                                           | src/gpu/hosted.ts:165 (Hosted.values)                                           |     – |     0 | medium   |
| D71  | Hosted shader patches always read zero from setting.weight                                                                            | src/gpu/hosted.ts:158 (Hosted.values)                                           |     – |     0 | medium   |
| D72  | The stand-in evaluates shader patches at silent weights.                                                                              | src/gpu/hosted.ts:164 (Hosted.values)                                           |     – |     0 | medium   |
| D73  | The host runner cache grows across disposed mixes.                                                                                    | src/gpu/hosted.ts:39 (hostRunner)                                               |     – |     0 | low      |
| D74  | Hosted shader callbacks always receive zero for dt                                                                                    | src/gpu/hosted.ts:100 (Hosted.values)                                           |     – |     0 | medium   |
| D75  | Hosted rows survive an empty subject registration                                                                                     | src/gpu/hosted.ts:151 (Hosted.place)                                            |     – |     0 | low      |
| D76  | Refused hosted sampling still executes keep initializers                                                                              | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                     |     – |     0 | medium   |
| D77  | An empty vector channel makes compilation of unrelated GPU channels fail                                                              | src/gpu/hosted.ts:42 (hostRunner)                                               |     – |     0 | low      |
| D78  | A one-axis angle vector cannot be folded through the shader stand-in                                                                  | src/gpu/hosted.ts:187 (Hosted.values)                                           |     – |     0 | low      |
| D79  | The host runner passes shader callbacks a frame delta of zero                                                                         | src/gpu/hosted.ts:182 (Hosted.values)                                           |     – |     0 | medium   |
| D80  | Leaving out a channel named `constructor` can make the host refuse a hosted shader voice                                              | src/gpu/hosted.ts:185 (Hosted.values)                                           |     – |     0 | low      |
| D81  | A hosted shader runs its state initializers even when it refuses the voice                                                            | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                     |     – |     0 | medium   |
| D82  | Unregistering all subjects leaves the hosted frame's CPU arrays allocated                                                             | src/gpu/hosted.ts:151 (Hosted.place)                                            |     – |     0 | medium   |
| D83  | A hosted shader runs its state initializer before it refuses the sample                                                               | src/gpu/hosted.ts:106 (Hosted.setting.keep)                                     |     – |     0 | medium   |
| D84  | Unregistering every subject leaves the previous hosted rows in place                                                                  | src/gpu/hosted.ts:151 (Hosted.place)                                            |     – |     0 | low      |
| D85  | Shader stand-ins always pass a zero sampling gap to their CPU callback                                                                | src/gpu/hosted.ts:182 (Hosted.values)                                           |     – |     0 | medium   |
| D86  | The dt passed to a hosted shader patch leaves out frames where the voice was probed at zero weight                                    | src/gpu/hosted.ts:176 (Hosted.values)                                           |     – |     0 | medium   |
| D87  | Hosted dt ignores recent CPU probes of a voice with shared records                                                                    | src/gpu/hosted.ts:186 (Hosted.values)                                           |     – |     0 | medium   |
| D88  | Seeking back across a drop cannot restore the hosted subject clock                                                                    | src/gpu/hosted.ts:252 (Hosted.drop)                                             |     – |     0 | medium   |
| D89  | CPU probes cannot inherit the sampling clock of a patch sampled on the stand-in, so a CPU probe after a hosted fold gets the wrong dt | src/gpu/hosted.ts:215 (Hosted.commit)                                           |     – |     0 | medium   |
| D90  | The hosted shader skips the subject-specific host lookup                                                                              | src/gpu/hosted.ts:167 (Hosted.values)                                           |     – |     0 | low      |
| D91  | Closing from a hosted shader callback leaves hosted rows retained                                                                     | src/gpu/hosted.ts:146 (Hosted.place)                                            |     – |     0 | low      |
| D92  | Answers for unregistered objects remain strongly held by a long-lived voice with history                                              | src/gpu/answers.ts:223 (Answers.record)                                         |    11 |     4 | medium   |
| D93  | Re-registering a subject hides its earlier GPU meeting after a seek back                                                              | src/gpu/met.ts:158 (Met.relist)                                                 |    11 |     5 | medium   |
| D94  | Retargeting an established spring can ask the target for an unrelated new subject                                                     | src/gpu/met.ts:83 (Met.delay)                                                   |    11 |     3 | medium   |
| D95  | GPU meeting history grows without bound on a paused mix with bounded in-memory history                                                | src/gpu/met.ts:28 (keep)                                                        |    11 |     3 | medium   |
| D96  | A CPU probe immediately after a seek can replace the restored GPU target answer                                                       | src/gpu/answers.ts:171 (Answers.back)                                           |    12 |     1 | medium   |
| D97  | Hosted callbacks continue sampling the superseded subject list after a relist                                                         | src/gpu/hosted.ts:165 (Hosted.values)                                           |    12 |     1 | medium   |
| D98  | A replaced registration still runs target callbacks on its remaining rows                                                             | src/gpu/answers.ts:440 (Answers.answer)                                         |    12 |     1 | medium   |
| D99  | Reading an already folded spring from its target callback can recurse until the stack overflows                                       | src/gpu/met.ts:68 (Met constructor, unheld hook)                                |    13 |     1 | medium   |
| D100 | A motion subject revived after a full fade inherits its pre-fade GPU meeting before it is read again                                  | src/gpu/met.ts:69 (Met constructor)                                             |    14 |     1 | medium   |
