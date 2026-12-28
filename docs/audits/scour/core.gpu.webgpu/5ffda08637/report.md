# core.gpu.webgpu: saturation

Repeated blind reviews of the area `core.gpu.webgpu` (7 files, 821 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D64 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.37. `skulkr ledger report core.gpu.webgpu` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   3 |        7 |   7 |   0 |          – |      – |        – | $0.24 |    $0.03 |     1.6 |
|   2 | codex  |        9 |   1 |       11 |   6 |   5 |       12.8 |    1.8 |    14.1% | $0.28 |    $0.05 |     2.1 |
|   3 | codex  |        6 |   1 |       12 |   5 |   4 |       14.1 |    2.1 |    12.6% | $0.25 |    $0.06 |     1.6 |
|   4 | codex  |        5 |   4 |       17 |  10 |   4 |       26.4 |    9.4 |    29.2% | $0.53 |    $0.08 |     2.3 |
|   5 | codex  |        7 |   4 |       22 |  13 |   6 |       33.3 |   11.3 |    31.1% | $0.69 |    $0.09 |     4.0 |
|   6 | codex  |        4 |   2 |       25 |  15 |   7 |       38.4 |   13.4 |    33.3% | $0.68 |    $0.11 |     3.7 |
|   7 | codex  |        5 |   1 |       26 |  13 |   9 |       34.0 |    8.0 |    24.6% | $0.50 |    $0.12 |     2.8 |
|   8 | codex  |        4 |   4 |       30 |  17 |   9 |       44.0 |   14.0 |    31.4% | $0.31 |    $0.12 |     1.7 |
|   9 | codex  |        4 |   1 |       31 |  15 |  12 |       39.3 |    8.3 |    24.5% | $0.32 |    $0.12 |     1.6 |
|  10 | codex  |        5 |   0 |       31 |  13 |  11 |       37.9 |    6.9 |    19.5% | $0.33 |    $0.13 |     2.0 |
|  11 | codex  |        6 |   2 |       33 |  15 |  10 |       43.2 |   10.2 |    21.3% | $0.39 |    $0.14 |     2.4 |
|  12 | codex  |        3 |   0 |       33 |  15 |  10 |       43.3 |   10.3 |    20.6% | $0.32 |    $0.15 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        7 |        7.4 |    0.4 |     7.3% |       – |
| all sources | Chao2     |        15 |       37 |       12.0 |   11.7 |    16.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                     | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Hosted shader patches run for subjects outside their target                                                        | src/gpu/hosted.ts:165 (Hosted.values)                     |     1 |     3 | medium   |
| D2  | Hosted shader patches always read zero from setting.weight                                                         | src/gpu/hosted.ts:158 (Hosted.values)                     |     2 |     2 | medium   |
| D3  | Values admission leaves out staggered fade curves                                                                  | src/gpu/prepare.ts:46 (roomOf)                            |     1 |     2 | medium   |
| D4  | Hosted channel masks can put the values binding over its limit                                                     | src/gpu/prepare.ts:62 (prepare)                           |     1 |     2 | medium   |
| D5  | A motion mirror can remain subscribed after GPU folding stops                                                      | src/gpu/mirrors.ts:42 (Mirrors)                           |     6 |     1 | medium   |
| D6  | The host fallback allocates and samples rows before checking their size                                            | src/gpu/prepare.ts:97 (prepare)                           |     1 |     3 | medium   |
| D7  | One refused hosted voice suppresses unrelated GPU channels                                                         | src/gpu/prepare.ts:104 (prepare)                          |     – |     0 | medium   |
| D8  | A mirror that throws during construction leaves an orphaned motion watch.                                          | src/gpu/mirrors.ts:81 (Mirrors.of)                        |     – |     0 | medium   |
| D9  | The stand-in evaluates shader patches at silent weights.                                                           | src/gpu/hosted.ts:164 (Hosted.values)                     |     2 |     1 | medium   |
| D10 | Motion mirror setup initializes subjects excluded by the voice.                                                    | src/gpu/prepare.ts:71 (prepare)                           |     – |     0 | medium   |
| D11 | Clearing mirrors retains their previous subject list and size.                                                     | src/gpu/mirrors.ts:121 (Mirrors.clear)                    |     2 |     1 | medium   |
| D12 | The host runner cache grows across disposed mixes.                                                                 | src/gpu/hosted.ts:39 (hostRunner)                         |     – |     0 | low      |
| D13 | The WebGPU device interface rejects the browser device it documents                                                | src/gpu/webgpu.ts:72 (GpuDevice.createBindGroupLayout)    |     – |     0 | medium   |
| D14 | Fade curves can push the values buffer over its storage binding limit                                              | src/gpu/submit.ts:42 (submit)                             |     – |     0 | medium   |
| D15 | Missing subject fields can upload NaN instead of the default zero                                                  | src/gpu/buffers.ts:57 (Buffers.subjects)                  |     – |     0 | low      |
| D16 | A rejected stand-in can commit live motion changes                                                                 | src/gpu/prepare.ts:85 (prepare)                           |     1 |     1 | medium   |
| D17 | A closed mix keeps its GPU side and its last host allocations alive                                                | src/gpu/engine.ts:43 (gpu.create)                         |     1 |     3 | medium   |
| D18 | Touching a changed subject leaves its GPU shader fields stale                                                      | src/gpu/buffers.ts:51 (Buffers.subjects)                  |     1 |     2 | medium   |
| D19 | The documented GPU side lookup throws after the mix closes.                                                        | src/gpu/engine.ts:45 (gpu)                                |     2 |     2 | low      |
| D20 | The engine documentation incorrectly promises previous-frame readback on the first read.                           | src/gpu/engine.ts:28 (gpu)                                |     3 |     1 | low      |
| D21 | Stand-in kernels can move a role past an intervening voice                                                         | src/gpu/stand-in.ts:56 (standIn)                          |     – |     0 | high     |
| D22 | Revisiting a cached kernel leaves ready pointing at another pipeline                                               | src/gpu/kernels.ts:77 (Kernels.choose)                    |     – |     0 | medium   |
| D23 | A compilation completing after clear repopulates the discarded kernel list                                         | src/gpu/kernels.ts:86 (Kernels.choose)                    |     – |     0 | medium   |
| D24 | Compiled pipelines accumulate for every distinct subject count                                                     | src/gpu/kernels.ts:72 (Kernels.choose)                    |     – |     0 | medium   |
| D25 | A retired shader that fails compilation can keep later shaders off the GPU                                         | src/gpu/kernels.ts:74 (Kernels.choose)                    |     – |     0 | high     |
| D26 | Stand-in scoring counts hosted voices it has already removed                                                       | src/gpu/stand-in.ts:60 (standIn)                          |     – |     0 | low      |
| D27 | A failed kernel leaves reasons empty while all GPU channels are unavailable                                        | src/gpu/kernels.ts:92 (Kernels.choose)                    |     – |     0 | medium   |
| D28 | A stand-in can be selected even when its hosted values cannot fit.                                                 | src/gpu/kernels.ts:104 (Kernels.choose)                   |     – |     0 | medium   |
| D29 | Pending stand-ins leave missing GPU channels unexplained.                                                          | src/gpu/kernels.ts:92 (Kernels.choose)                    |     – |     0 | medium   |
| D30 | Kernels from superseded runner generations remain cached for the lifetime of the mix.                              | src/gpu/kernels.ts:76 (Kernels.choose)                    |     – |     0 | medium   |
| D31 | Collecting compile diagnostics can replace the original pipeline error.                                            | src/gpu/compile.ts:65 (compile)                           |     – |     0 | low      |
| D32 | Registry listeners are told about a GPU mix before its side and close handler exist                                | src/gpu/engine.ts:40 (gpu.create)                         |     – |     0 | medium   |
| D33 | Closing a GPU mix makes gpuOf throw for a mix the GPU engine made                                                  | src/gpu/engine.ts:45 (gpu)                                |     4 |     1 | low      |
| D34 | The documented device request dereferences an adapter that can be null                                             | src/gpu/engine.ts:21 (GpuOptions)                         |     5 |     1 | low      |
| D35 | A close that is refused while a read is in progress still tears down the GPU side                                  | src/gpu/engine.ts:43 (gpu)                                |     – |     0 | medium   |
| D36 | A failed kernel removes outputs that the compiled stand-in can still fold                                          | src/gpu/kernels.ts:86 (Kernels.choose)                    |     – |     0 | medium   |
| D37 | A wider stand-in can block a narrower stand-in that fits the role limit                                            | src/gpu/kernels.ts:109 (Kernels.choose)                   |     – |     0 | medium   |
| D38 | Cyclic workloads can evict every compiled kernel before its next use, so it recompiles every time                  | src/gpu/kernels.ts:81 (Kernels.choose)                    |     – |     0 | medium   |
| D39 | A fresh motion that targets none of the registered subjects makes prepare recurse until the stack overflows        | src/gpu/prepare.ts:107 (prepare)                          |     4 |     2 | high     |
| D40 | A hosted shader runs its state initializer before it refuses the sample                                            | src/gpu/hosted.ts:106 (Hosted.setting.keep)               |     4 |     2 | medium   |
| D41 | The GpuBuffer type for GPU channel buffers needs a cast before typed WebGPU renderers can bind it                  | src/gpu/webgpu.ts:4 (GpuBuffer)                           |     4 |     2 | low      |
| D42 | Buffer growth can pick a size that cannot be bound when the device's storage binding limit is not aligned          | src/gpu/buffers.ts:38 (Buffers.sized)                     |     4 |     1 | low      |
| D43 | A fold can commit a due motion retarget even though the subject upload after it fails                              | src/gpu/prepare.ts:161 (prepare, returned place callback) |     5 |     1 | medium   |
| D44 | When prepare rejects a stand-in because its table does not fit, a narrower stand-in that would fit cannot fold     | src/gpu/prepare.ts:158 (prepare)                          |     5 |     1 | medium   |
| D45 | Growing a storage buffer can pick a size larger than the device's buffer allocation limit                          | src/gpu/buffers.ts:37 (Buffers.sized)                     |     5 |     3 | low      |
| D46 | Unregistering every subject leaves the previous hosted rows in place                                               | src/gpu/hosted.ts:151 (Hosted.place)                      |     5 |     1 | low      |
| D47 | Shader stand-ins always pass a zero sampling gap to their CPU callback                                             | src/gpu/hosted.ts:182 (Hosted.values)                     |     6 |     2 | medium   |
| D48 | A staggered incoming motion commits changes past its frozen first frame                                            | src/gpu/prepare.ts:98 (prepare)                           |     6 |     1 | medium   |
| D49 | The subject upload cache keeps references to old subjects alive after device loss                                  | src/gpu/buffers.ts:73 (Buffers.subjects)                  |     7 |     1 | medium   |
| D50 | A lost device keeps the last uploaded subject list alive                                                           | src/gpu/buffers.ts:62 (Buffers.subjects)                  |     – |     0 | medium   |
| D51 | Touching a subject does not refresh its uploaded GPU fields, so they stay stale                                    | src/gpu/buffers.ts:51 (Buffers.subjects)                  |     – |     0 | medium   |
| D52 | Clearing the registration leaves the previous subject list retained by the upload cache                            | src/gpu/buffers.ts:62 (Buffers.subjects)                  |     – |     0 | medium   |
| D53 | Subject uploads replace inherited numeric fields with zero instead of reading them                                 | src/gpu/buffers.ts:57 (Buffers.subjects)                  |     – |     0 | low      |
| D54 | Small subject lists leave most subjects out of the twin check                                                      | src/gpu/twins.ts:28 (sample)                              |     – |     0 | medium   |
| D55 | The twin check misses non-finite disagreements                                                                     | src/gpu/twins.ts:53 (compare)                             |     – |     0 | medium   |
| D56 | Twin checks conflate discrepancies from different runners                                                          | src/gpu/twins.ts:41 (compare)                             |     – |     0 | medium   |
| D57 | A refused twin map permanently consumes the runner's check                                                         | src/gpu/twins.ts:87 (Twins.after)                         |     – |     0 | low      |
| D58 | Development twin sampling runs unrelated CPU patch side effects.                                                   | src/gpu/twins.ts:35 (sample)                              |     – |     0 | medium   |
| D59 | Twin checks leave their staging buffers alive after close                                                          | src/gpu/twins.ts:78 (compare)                             |     – |     0 | medium   |
| D60 | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                 | src/gpu/twins.ts:128 (Twins.after)                        |     – |     0 | low      |
| D61 | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked | src/gpu/twins.ts:126 (Twins.after)                        |     – |     0 | medium   |
| D62 | The twin check falsely warns when f32 timing crosses a supported discontinuity.                                    | src/gpu/twins.ts:60 (differs)                             |     – |     0 | low      |
| D63 | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped         | src/gpu/twins.ts:173 (Twins.after)                        |     – |     0 | low      |
| D64 | A cached stand-in can exceed the device's buffer limits after the subject list grows                               | src/gpu/kernels.ts:106 (Kernels.choose)                   |     8 |     5 | medium   |
| D65 | Shader changes can queue an unbounded number of obsolete compilations                                              | src/gpu/kernels.ts:80 (Kernels.choose)                    |     8 |     5 | medium   |
| D66 | Output buffer reuse can prevent overflow flags from being reset                                                    | src/gpu/submit.ts:43 (submit)                             |     8 |     4 | low      |
| D67 | An empty shader diagnostic list hides the pipeline error from the log                                              | src/gpu/compile.ts:67 (compile)                           |     8 |     4 | low      |
| D68 | Re-registering subjects from the field callback dispatches with mismatched rows                                    | src/gpu/buffers.ts:69 (Buffers.subjects)                  |     9 |     2 | medium   |
| D69 | A frame with no eligible channels can expose the previous kernel's rejected ready promise                          | src/gpu/kernels.ts:126 (Kernels.unselect)                 |    11 |     1 | low      |
| D70 | A registry close listener can still read and dispatch GPU work on the closing mix                                  | src/gpu/engine.ts:54 (gpu)                                |    11 |     1 | low      |
