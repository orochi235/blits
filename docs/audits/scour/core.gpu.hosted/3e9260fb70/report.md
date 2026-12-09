# core.gpu.hosted: saturation

Repeated blind reviews of the area `core.gpu.hosted` (4 files, 556 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next defect would cost about $0.35, over the limit of $0.34 (4× the $0.08 going rate). The next defect should cost about $0.35. `skulkr scour report core.gpu.hosted` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.60 |    $0.10 |     3.3 |
|   2 | codex  |        5 |   2 |        8 |   5 |   3 |       10.1 |    2.1 |    20.7% | $0.55 |    $0.14 |     3.1 |
|   3 | codex  |        7 |   2 |       10 |   5 |   2 |       14.2 |    4.2 |    19.8% | $0.72 |    $0.19 |     3.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       15 |       19.1 |    4.1 |    20.9% |       – |
| all sources | Chao2     |         6 |       15 |        3.0 |    4.1 |    20.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                     | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Hosted shader patches run for subjects outside their target                                                    | src/gpu/hosted.ts:165 (Hosted.values)                     |     – |     0 | medium   |
| D2  | Hosted shader patches always read zero from setting.weight                                                     | src/gpu/hosted.ts:158 (Hosted.values)                     |     – |     0 | medium   |
| D3  | Values admission leaves out staggered fade curves                                                              | src/gpu/prepare.ts:46 (roomOf)                            |     – |     0 | medium   |
| D4  | Hosted channel masks can put the values binding over its limit                                                 | src/gpu/prepare.ts:62 (prepare)                           |     – |     0 | medium   |
| D5  | A motion mirror can remain subscribed after GPU folding stops                                                  | src/gpu/mirrors.ts:42 (Mirrors)                           |     – |     0 | medium   |
| D6  | The host fallback allocates and samples rows before checking their size                                        | src/gpu/prepare.ts:97 (prepare)                           |     – |     0 | medium   |
| D7  | One refused hosted voice suppresses unrelated GPU channels                                                     | src/gpu/prepare.ts:104 (prepare)                          |     – |     0 | medium   |
| D8  | A mirror that throws during construction leaves an orphaned motion watch.                                      | src/gpu/mirrors.ts:81 (Mirrors.of)                        |     1 |     3 | medium   |
| D9  | The stand-in evaluates shader patches at silent weights.                                                       | src/gpu/hosted.ts:164 (Hosted.values)                     |     – |     0 | medium   |
| D10 | Motion mirror setup initializes subjects excluded by the voice.                                                | src/gpu/prepare.ts:71 (prepare)                           |     – |     0 | medium   |
| D11 | Clearing mirrors retains their previous subject list and size.                                                 | src/gpu/mirrors.ts:121 (Mirrors.clear)                    |     – |     0 | medium   |
| D12 | The host runner cache grows across disposed mixes.                                                             | src/gpu/hosted.ts:39 (hostRunner)                         |     – |     0 | low      |
| D13 | A rejected stand-in can commit live motion changes                                                             | src/gpu/prepare.ts:85 (prepare)                           |     1 |     1 | medium   |
| D14 | Hosted shader callbacks always receive zero for dt                                                             | src/gpu/hosted.ts:100 (Hosted.values)                     |     1 |     3 | medium   |
| D15 | Hosted rows survive an empty subject registration                                                              | src/gpu/hosted.ts:151 (Hosted.place)                      |     1 |     1 | low      |
| D16 | A motion that reaches none of the registered subjects can overflow the dispatch stack                          | src/gpu/prepare.ts:107 (prepare)                          |     1 |     2 | high     |
| D17 | Refused hosted sampling still executes keep initializers                                                       | src/gpu/hosted.ts:106 (Hosted.setting.keep)               |     1 |     3 | medium   |
| D18 | A failed incremental mirror upload drops the rows that a retry needs to re-upload                              | src/gpu/mirrors.ts:117 (Mirrors.upload)                   |     2 |     1 | low      |
| D19 | A staggered motion commits a future retarget while its arc still holds the first frame                         | src/gpu/prepare.ts:98 (prepare)                           |     2 |     2 | medium   |
| D20 | An empty vector channel makes compilation of unrelated GPU channels fail                                       | src/gpu/hosted.ts:42 (hostRunner)                         |     3 |     1 | low      |
| D21 | A one-axis angle vector cannot be folded through the shader stand-in                                           | src/gpu/hosted.ts:187 (Hosted.values)                     |     3 |     1 | low      |
| D22 | The host runner passes shader callbacks a frame delta of zero                                                  | src/gpu/hosted.ts:182 (Hosted.values)                     |     – |     0 | medium   |
| D23 | Leaving out a channel named `constructor` can make the host refuse a hosted shader voice                       | src/gpu/hosted.ts:185 (Hosted.values)                     |     – |     0 | low      |
| D24 | A stand-in that gets rejected can still commit motion retargets                                                | src/gpu/prepare.ts:88 (prepare)                           |     – |     0 | medium   |
| D25 | A hosted shader runs its state initializers even when it refuses the voice                                     | src/gpu/hosted.ts:106 (Hosted.setting.keep)               |     – |     0 | medium   |
| D26 | A staggered motion can consume a change while its arc still holds the first frame                              | src/gpu/prepare.ts:90 (prepare)                           |     – |     0 | medium   |
| D27 | Unregistering all subjects leaves the hosted frame's CPU arrays allocated                                      | src/gpu/hosted.ts:151 (Hosted.place)                      |     – |     0 | medium   |
| D28 | A fresh motion that targets none of the registered subjects makes prepare recurse until the stack overflows    | src/gpu/prepare.ts:107 (prepare)                          |     – |     0 | high     |
| D29 | A hosted shader runs its state initializer before it refuses the sample                                        | src/gpu/hosted.ts:106 (Hosted.setting.keep)               |     – |     0 | medium   |
| D30 | A fold can commit a due motion retarget even though the subject upload after it fails                          | src/gpu/prepare.ts:161 (prepare, returned place callback) |     – |     0 | medium   |
| D31 | When prepare rejects a stand-in because its table does not fit, a narrower stand-in that would fit cannot fold | src/gpu/prepare.ts:158 (prepare)                          |     – |     0 | medium   |
| D32 | Unregistering every subject leaves the previous hosted rows in place                                           | src/gpu/hosted.ts:151 (Hosted.place)                      |     – |     0 | low      |
| D33 | Shader stand-ins always pass a zero sampling gap to their CPU callback                                         | src/gpu/hosted.ts:182 (Hosted.values)                     |     – |     0 | medium   |
| D34 | A staggered incoming motion commits changes past its frozen first frame                                        | src/gpu/prepare.ts:98 (prepare)                           |     – |     0 | medium   |
