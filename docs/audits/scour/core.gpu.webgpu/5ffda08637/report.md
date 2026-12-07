# core.gpu.webgpu: saturation

Repeated blind reviews of the area `core.gpu.webgpu` (8 files, 821 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (11.3%). The next defect should cost about $0.28. `skulkr scour report core.gpu.webgpu` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.24 |    $0.03 |     1.6 |
|   2 | codex  |        9 |   4 |       11 |   6 |   5 |       12.8 |    1.8 |    14.1% | $0.28 |    $0.05 |     2.1 |
|   3 | codex  |        6 |   1 |       12 |   5 |   4 |       14.1 |    2.1 |    12.6% | $0.25 |    $0.06 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       17 |       20.8 |    3.8 |    11.3% |       – |
| all sources | Chao2     |         6 |       17 |        3.0 |    3.8 |    11.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | Hosted shader patches run for subjects outside their target                              | src/gpu/hosted.ts:165 (Hosted.values)                  |     1 |     3 | medium   |
| D2  | Hosted shader patches always read zero from setting.weight                               | src/gpu/hosted.ts:158 (Hosted.values)                  |     2 |     2 | medium   |
| D3  | Values admission leaves out staggered fade curves                                        | src/gpu/prepare.ts:46 (roomOf)                         |     1 |     2 | medium   |
| D4  | Hosted channel masks can put the values binding over its limit                           | src/gpu/prepare.ts:62 (prepare)                        |     1 |     2 | medium   |
| D5  | A motion mirror can remain subscribed after GPU folding stops                            | src/gpu/mirrors.ts:42 (Mirrors)                        |     – |     0 | medium   |
| D6  | The host fallback allocates and samples rows before checking their size                  | src/gpu/prepare.ts:97 (prepare)                        |     1 |     3 | medium   |
| D7  | One refused hosted voice suppresses unrelated GPU channels                               | src/gpu/prepare.ts:104 (prepare)                       |     – |     0 | medium   |
| D8  | A mirror that throws during construction leaves an orphaned motion watch.                | src/gpu/mirrors.ts:81 (Mirrors.of)                     |     – |     0 | medium   |
| D9  | The stand-in evaluates shader patches at silent weights.                                 | src/gpu/hosted.ts:164 (Hosted.values)                  |     2 |     1 | medium   |
| D10 | Motion mirror setup initializes subjects excluded by the voice.                          | src/gpu/prepare.ts:71 (prepare)                        |     – |     0 | medium   |
| D11 | Clearing mirrors retains their previous subject list and size.                           | src/gpu/mirrors.ts:121 (Mirrors.clear)                 |     2 |     1 | medium   |
| D12 | The host runner cache grows across disposed mixes.                                       | src/gpu/hosted.ts:39 (hostRunner)                      |     – |     0 | low      |
| D13 | The WebGPU device interface rejects the browser device it documents                      | src/gpu/webgpu.ts:72 (GpuDevice.createBindGroupLayout) |     – |     0 | medium   |
| D14 | Fade curves can push the values buffer over its storage binding limit                    | src/gpu/submit.ts:42 (submit)                          |     – |     0 | medium   |
| D15 | Missing subject fields can upload NaN instead of the default zero                        | src/gpu/buffers.ts:57 (Buffers.subjects)               |     – |     0 | low      |
| D16 | A rejected stand-in can commit live motion changes                                       | src/gpu/prepare.ts:85 (prepare)                        |     1 |     1 | medium   |
| D17 | A closed mix keeps its GPU side and its last host allocations alive                      | src/gpu/engine.ts:43 (gpu.create)                      |     1 |     3 | medium   |
| D18 | Touching a changed subject leaves its GPU shader fields stale                            | src/gpu/buffers.ts:51 (Buffers.subjects)               |     1 |     2 | medium   |
| D19 | The documented GPU side lookup throws after the mix closes.                              | src/gpu/engine.ts:45 (gpu)                             |     2 |     1 | low      |
| D20 | The engine documentation incorrectly promises previous-frame readback on the first read. | src/gpu/engine.ts:28 (gpu)                             |     3 |     1 | low      |
