# core.gpu.timings: saturation

Repeated blind reviews of the area `core.gpu.timings` (3 files, 946 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.28. `skulkr ledger report core.gpu.timings` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.28 |    $0.03 |     1.9 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.30 |    $0.04 |     2.2 |
|   3 | codex  |        8 |   2 |       16 |   8 |   4 |       21.3 |    5.3 |    19.0% | $0.30 |    $0.06 |     2.1 |
|   4 | codex  |        5 |   5 |       21 |  13 |   4 |       36.8 |   15.8 |    32.7% | $0.64 |    $0.07 |     3.8 |
|   5 | codex  |        5 |   1 |       22 |  11 |   7 |       28.9 |    6.9 |    22.6% | $0.56 |    $0.09 |     2.8 |
|   6 | codex  |        4 |   2 |       24 |  13 |   5 |       38.1 |   14.1 |    27.5% | $0.64 |    $0.11 |     3.2 |
|   7 | codex  |        6 |   1 |       25 |  12 |   6 |       35.3 |   10.3 |    22.4% | $0.74 |    $0.14 |     3.7 |
|   8 | codex  |        6 |   6 |       31 |  18 |   6 |       54.6 |   23.6 |    31.6% | $0.39 |    $0.12 |     3.1 |
|   9 | codex  |        7 |   2 |       33 |  15 |  11 |       42.1 |    9.1 |    21.5% | $0.39 |    $0.13 |     3.2 |
|  10 | codex  |        6 |   2 |       35 |  17 |   7 |       53.6 |   18.6 |    24.0% | $0.43 |    $0.13 |     3.0 |
|  11 | codex  |        6 |   1 |       36 |  16 |   8 |       50.5 |   14.5 |    20.5% | $0.42 |    $0.14 |     2.7 |
|  12 | codex  |        6 |   1 |       37 |  16 |   8 |       51.7 |   14.7 |    19.0% | $0.35 |    $0.15 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        12 |       37 |       12.0 |   14.7 |    19.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                     | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Hosted shader patches run for subjects outside their target                                                        | src/gpu/hosted.ts:165 (Hosted.values)                     |     1 |     3 | medium   |
| D2  | Hosted shader patches always read zero from setting.weight                                                         | src/gpu/hosted.ts:158 (Hosted.values)                     |     1 |     1 | medium   |
| D3  | Values admission leaves out staggered fade curves                                                                  | src/gpu/prepare.ts:46 (roomOf)                            |     1 |     3 | medium   |
| D4  | Hosted channel masks can put the values binding over its limit                                                     | src/gpu/prepare.ts:62 (prepare)                           |     1 |     1 | low      |
| D5  | A motion mirror can remain subscribed after GPU folding stops                                                      | src/gpu/mirrors.ts:42 (Mirrors)                           |     1 |     2 | medium   |
| D6  | Staged timing code buffers accumulate without a GPU placement                                                      | src/gpu/timings.ts:345 (Timings.place)                    |     1 |     3 | medium   |
| D7  | The host fallback allocates and samples rows before checking their size                                            | src/gpu/prepare.ts:97 (prepare)                           |     1 |     2 | medium   |
| D8  | One refused hosted voice suppresses unrelated GPU channels                                                         | src/gpu/prepare.ts:104 (prepare)                          |     1 |     3 | medium   |
| D9  | Packing delays as single floats can move the start of a stagger                                                    | src/gpu/timings.ts:96 (Block constructor)                 |     1 |     2 | low      |
| D10 | A long stagger can quantize a short fade-in                                                                        | src/gpu/timings.ts:217 (Block.lay)                        |     1 |     2 | low      |
| D11 | A mirror that throws during construction leaves an orphaned motion watch.                                          | src/gpu/mirrors.ts:81 (Mirrors.of)                        |     2 |     1 | medium   |
| D12 | Signed zero can force an unnecessary per-subject timing layout.                                                    | src/gpu/levels.ts:44 (distinct)                           |     2 |     1 | low      |
| D13 | The stand-in evaluates shader patches at silent weights.                                                           | src/gpu/hosted.ts:164 (Hosted.values)                     |     2 |     1 | medium   |
| D14 | Motion mirror setup initializes subjects excluded by the voice.                                                    | src/gpu/prepare.ts:71 (prepare)                           |     2 |     1 | medium   |
| D15 | Clearing mirrors retains their previous subject list and size.                                                     | src/gpu/mirrors.ts:121 (Mirrors.clear)                    |     3 |     1 | medium   |
| D16 | The host runner cache grows across disposed mixes.                                                                 | src/gpu/hosted.ts:39 (hostRunner)                         |     3 |     1 | low      |
| D17 | The host runner passes shader callbacks a frame delta of zero                                                      | src/gpu/hosted.ts:182 (Hosted.values)                     |     4 |     3 | medium   |
| D18 | Leaving out a channel named `constructor` can make the host refuse a hosted shader voice                           | src/gpu/hosted.ts:185 (Hosted.values)                     |     4 |     1 | low      |
| D19 | A stand-in that gets rejected can still commit motion retargets                                                    | src/gpu/prepare.ts:88 (prepare)                           |     4 |     3 | medium   |
| D20 | A hosted shader runs its state initializers even when it refuses the voice                                         | src/gpu/hosted.ts:106 (Hosted.setting.keep)               |     4 |     2 | medium   |
| D21 | Unregistering subjects leaves their timing code buffers allocated                                                  | src/gpu/timings.ts:271 (Timings.clear)                    |     4 |     4 | medium   |
| D22 | Delay compression keeps a full 32 KiB array alive for every small stagger                                          | src/gpu/levels.ts:63 (distinct)                           |     5 |     1 | low      |
| D23 | A staggered motion can consume a change while its arc still holds the first frame                                  | src/gpu/prepare.ts:90 (prepare)                           |     6 |     2 | medium   |
| D24 | Unregistering all subjects leaves the hosted frame's CPU arrays allocated                                          | src/gpu/hosted.ts:151 (Hosted.place)                      |     6 |     1 | medium   |
| D25 | Cueing a voice that runs only on the CPU still stages GPU timing codes for the subjects it names                   | src/gpu/timings.ts:293 (Timings.stage)                    |     7 |     1 | low      |
| D26 | Small subject lists leave most subjects out of the twin check                                                      | src/gpu/twins.ts:28 (sample)                              |     – |     0 | medium   |
| D27 | The twin check misses non-finite disagreements                                                                     | src/gpu/twins.ts:53 (compare)                             |     – |     0 | medium   |
| D28 | Twin checks conflate discrepancies from different runners                                                          | src/gpu/twins.ts:41 (compare)                             |     – |     0 | medium   |
| D29 | A refused twin map permanently consumes the runner's check                                                         | src/gpu/twins.ts:87 (Twins.after)                         |     – |     0 | low      |
| D30 | Development twin sampling runs unrelated CPU patch side effects.                                                   | src/gpu/twins.ts:35 (sample)                              |     – |     0 | medium   |
| D31 | Twin checks leave their staging buffers alive after close                                                          | src/gpu/twins.ts:78 (compare)                             |     – |     0 | medium   |
| D32 | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                 | src/gpu/twins.ts:128 (Twins.after)                        |     – |     0 | low      |
| D33 | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked | src/gpu/twins.ts:126 (Twins.after)                        |     – |     0 | medium   |
| D34 | The twin check falsely warns when f32 timing crosses a supported discontinuity.                                    | src/gpu/twins.ts:60 (differs)                             |     – |     0 | low      |
| D35 | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped         | src/gpu/twins.ts:173 (Twins.after)                        |     – |     0 | low      |
| D36 | Rounded weights can change the result for held opposite angles that pass eligibility                               | src/gpu/facing.ts:44 (anglesPart)                         |     8 |     5 | medium   |
| D37 | Packing can move a linear easing jump across a sampled phase without detection                                     | src/gpu/strays.ts:46 (pointsStray)                        |     8 |     3 | medium   |
| D38 | An exactly packable Bézier can amplify phase rounding beyond the GPU tolerance                                     | src/gpu/strays.ts:19 (bezierStrays)                       |     8 |     2 | medium   |
| D39 | Abandoned history branches retain staged timing buffers                                                            | src/gpu/timings.ts:308 (pruneSent)                        |     8 |     4 | medium   |
| D40 | A paused mix cannot confirm a persistent twin mismatch                                                             | src/gpu/twins.ts:178 (Twins.before)                       |     8 |     4 | low      |
| D41 | An aggregate twin mismatch can retire checks for correct runners                                                   | src/gpu/twins.ts:118 (compare)                            |     8 |     4 | medium   |
| D42 | Moving angle keys can go the opposite way round inside a role                                                      | src/gpu/facing.ts:100 (facing)                            |     9 |     1 | medium   |
| D43 | A barely weighted shader can pass its twin check before its error becomes visible                                  | src/gpu/twins.ts:119 (compare)                            |     9 |     1 | low      |
| D44 | The facing check reads folded ink stops as transparent colors                                                      | src/gpu/facing.ts:56 (huesPart)                           |    10 |     3 | medium   |
| D45 | Opposite shader errors from two runners can cancel out, so both pass their twin checks                             | src/gpu/twins.ts:113 (compareMapped)                      |    10 |     2 | medium   |
| D46 | The final staggered voice's GPU timing buffers can survive its retirement                                          | src/gpu/timings.ts:306 (Timings.pruneSent)                |    11 |     1 | low      |
| D47 | A flat easing segment can be rejected as a changed curve when its endpoints round together                         | src/gpu/strays.ts:48 (pointsStray)                        |    12 |     1 | low      |
| D48 | Values admission leaves out staggered fade curves                                                                  | src/gpu/prepare.ts:46 (roomOf)                            |     – |     0 | medium   |
| D49 | Hosted channel masks can put the values binding over its limit                                                     | src/gpu/prepare.ts:62 (prepare)                           |     – |     0 | medium   |
| D50 | The host fallback allocates and samples rows before checking their size                                            | src/gpu/prepare.ts:97 (prepare)                           |     – |     0 | medium   |
| D51 | One refused hosted voice suppresses unrelated GPU channels                                                         | src/gpu/prepare.ts:104 (prepare)                          |     – |     0 | medium   |
| D52 | Motion mirror setup initializes subjects excluded by the voice.                                                    | src/gpu/prepare.ts:71 (prepare)                           |     – |     0 | medium   |
| D53 | A rejected stand-in can commit live motion changes                                                                 | src/gpu/prepare.ts:85 (prepare)                           |     – |     0 | medium   |
| D54 | A motion that reaches none of the registered subjects can overflow the dispatch stack                              | src/gpu/prepare.ts:107 (prepare)                          |     – |     0 | high     |
| D55 | A staggered motion commits a future retarget while its arc still holds the first frame                             | src/gpu/prepare.ts:98 (prepare)                           |     – |     0 | medium   |
| D56 | A stand-in that gets rejected can still commit motion retargets                                                    | src/gpu/prepare.ts:88 (prepare)                           |     – |     0 | medium   |
| D57 | A staggered motion can consume a change while its arc still holds the first frame                                  | src/gpu/prepare.ts:90 (prepare)                           |     – |     0 | medium   |
| D58 | A fresh motion that targets none of the registered subjects makes prepare recurse until the stack overflows        | src/gpu/prepare.ts:107 (prepare)                          |     – |     0 | high     |
| D59 | A fold can commit a due motion retarget even though the subject upload after it fails                              | src/gpu/prepare.ts:161 (prepare, returned place callback) |     – |     0 | medium   |
| D60 | When prepare rejects a stand-in because its table does not fit, a narrower stand-in that would fit cannot fold     | src/gpu/prepare.ts:158 (prepare)                          |     – |     0 | medium   |
| D61 | A staggered incoming motion commits changes past its frozen first frame                                            | src/gpu/prepare.ts:98 (prepare)                           |     – |     0 | medium   |
| D62 | An unusable wide stand-in can throw before a viable narrow one is tried                                            | src/gpu/prepare.ts:140 (prepare)                          |     – |     0 | medium   |
| D63 | The native values budget rules out shaders whose hosted rows fit                                                   | src/gpu/prepare.ts:52 (roomOf)                            |     – |     0 | low      |
| D64 | Closing during a due motion release can allocate GPU buffers after teardown                                        | src/gpu/prepare.ts:174 (prepare's place callback)         |     – |     0 | medium   |
| D65 | Stand-ins that cannot fit still call initializers for previously unseen motion subjects                            | src/gpu/prepare.ts:90 (prepare)                           |     – |     0 | medium   |
| D66 | Delayed voices can wrap their pass index after the base is clamped                                                 | src/gpu/columns.ts:51 (passBits)                          |     – |     0 | low      |
| D67 | Staggered fractional loops use the wrong pass before the end and the wrong phase at the end                        | src/gpu/row-clock.ts:35 (rowClock)                        |     – |     0 | medium   |
| D68 | A staggered shader with infinite duration encodes a NaN clock                                                      | src/gpu/row-clock.ts:37 (rowClock)                        |     – |     0 | low      |
| D69 | Long staggers can show a subject before its delay expires                                                          | src/gpu/row-clock.ts:46 (rowClock)                        |     – |     0 | low      |
| D70 | A staggered row can assign an exact pass boundary to the preceding pass                                            | src/gpu/row-clock.ts:49 (rowClock)                        |     – |     0 | medium   |
| D71 | A staggered loop can enter its next pass early on the GPU                                                          | src/gpu/row-clock.ts:50 (rowClock)                        |     – |     0 | medium   |
| D72 | A staggered backward loop can keep drawing after an owner takes away its clock                                     | src/gpu/row-clock.ts:54 (rowClock)                        |     – |     0 | medium   |
| D73 | Rebasing a long stagger can corrupt a shader's exactly representable lag                                           | src/gpu/row-clock.ts:64 (rowClock)                        |     – |     0 | low      |
| D74 | A stagger can erase a subject's pass and phase when the loop period is short                                       | src/gpu/row-clock.ts:41 (rowClock)                        |     – |     0 | low      |
