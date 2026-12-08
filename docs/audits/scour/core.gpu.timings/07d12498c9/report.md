# core.gpu.timings: saturation

Repeated blind reviews of the area `core.gpu.timings` (7 files, 946 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.0%). The next defect should cost about $0.15. `skulkr scour report core.gpu.timings` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.28 |    $0.03 |     1.9 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.30 |    $0.04 |     2.2 |
|   3 | codex  |        8 |   2 |       16 |   8 |   4 |       21.3 |    5.3 |    19.0% | $0.30 |    $0.06 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       16 |       21.3 |    5.3 |    19.0% |       – |
| all sources | Chao2     |         3 |       16 |        3.0 |    5.3 |    19.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                    | where                                     | first | codex | severity |
|-----|---------------------------------------------------------------------------|-------------------------------------------|------:|------:|----------|
| D1  | Hosted shader patches run for subjects outside their target               | src/gpu/hosted.ts:165 (Hosted.values)     |     1 |     3 | medium   |
| D2  | Hosted shader patches always read zero from setting.weight                | src/gpu/hosted.ts:158 (Hosted.values)     |     1 |     1 | medium   |
| D3  | Values admission leaves out staggered fade curves                         | src/gpu/prepare.ts:46 (roomOf)            |     1 |     3 | medium   |
| D4  | Hosted channel masks can put the values binding over its limit            | src/gpu/prepare.ts:62 (prepare)           |     1 |     1 | low      |
| D5  | A motion mirror can remain subscribed after GPU folding stops             | src/gpu/mirrors.ts:42 (Mirrors)           |     1 |     2 | medium   |
| D6  | Staged timing code buffers accumulate without a GPU placement             | src/gpu/timings.ts:345 (Timings.place)    |     1 |     3 | medium   |
| D7  | The host fallback allocates and samples rows before checking their size   | src/gpu/prepare.ts:97 (prepare)           |     1 |     2 | medium   |
| D8  | One refused hosted voice suppresses unrelated GPU channels                | src/gpu/prepare.ts:104 (prepare)          |     1 |     3 | medium   |
| D9  | Packing delays as single floats can move the start of a stagger           | src/gpu/timings.ts:96 (Block constructor) |     1 |     2 | low      |
| D10 | A long stagger can quantize a short fade-in                               | src/gpu/timings.ts:217 (Block.lay)        |     1 |     2 | low      |
| D11 | A mirror that throws during construction leaves an orphaned motion watch. | src/gpu/mirrors.ts:81 (Mirrors.of)        |     2 |     1 | medium   |
| D12 | Signed zero can force an unnecessary per-subject timing layout.           | src/gpu/levels.ts:44 (distinct)           |     2 |     1 | low      |
| D13 | The stand-in evaluates shader patches at silent weights.                  | src/gpu/hosted.ts:164 (Hosted.values)     |     2 |     1 | medium   |
| D14 | Motion mirror setup initializes subjects excluded by the voice.           | src/gpu/prepare.ts:71 (prepare)           |     2 |     1 | medium   |
| D15 | Clearing mirrors retains their previous subject list and size.            | src/gpu/mirrors.ts:121 (Mirrors.clear)    |     3 |     1 | medium   |
| D16 | The host runner cache grows across disposed mixes.                        | src/gpu/hosted.ts:39 (hostRunner)         |     3 |     1 | low      |
