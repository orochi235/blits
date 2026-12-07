# core.gpu.runner: saturation

Repeated blind reviews of the area `core.gpu.runner` (9 files, 992 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (13.2%). The next defect should cost about $0.09. `skulkr scour report core.gpu.runner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       15 |  15 |       15 |  15 |   0 |          – |      – |        – | $0.19 |    $0.01 |     1.7 |
|   2 | codex  |       13 |   1 |       16 |   4 |  12 |       16.3 |    0.3 |     2.0% | $0.23 |    $0.03 |     2.1 |
|   3 | codex  |       14 |   5 |       21 |   8 |   3 |       28.1 |    7.1 |    13.2% | $0.19 |    $0.03 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       21 |       28.1 |    7.1 |    13.2% |       – |
| all sources | Chao2     |         3 |       21 |        3.0 |    7.1 |    13.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|-------------------------------------------|------:|------:|----------|
| D1  | Stand-in kernels can move a role past an intervening voice                              | src/gpu/stand-in.ts:56 (standIn)          |     1 |     3 | high     |
| D2  | Revisiting a cached kernel leaves ready pointing at another pipeline                    | src/gpu/kernels.ts:77 (Kernels.choose)    |     1 |     3 | medium   |
| D3  | A compilation completing after clear repopulates the discarded kernel list              | src/gpu/kernels.ts:86 (Kernels.choose)    |     1 |     3 | medium   |
| D4  | Compiled pipelines accumulate for every distinct subject count                          | src/gpu/kernels.ts:72 (Kernels.choose)    |     1 |     3 | medium   |
| D5  | Stock runner layouts remain cached after all their mixes close                          | src/gpu/runner.ts:32 (cachedRunner)       |     1 |     3 | medium   |
| D6  | Retired shaders keep increasing the subject buffer's required width                     | src/gpu/bounds.ts:21 (overBinding)        |     1 |     3 | medium   |
| D7  | A retired shader that fails compilation can keep later shaders off the GPU              | src/gpu/kernels.ts:74 (Kernels.choose)    |     1 |     3 | high     |
| D8  | Independently valid shader helpers can collide when combined                            | src/gpu/kernel.ts:102 (kernel)            |     1 |     2 | medium   |
| D9  | Whitespace around a WGSL member dot breaks shader field rewriting                       | src/gpu/kernel.ts:50 (prefixed)           |     1 |     3 | medium   |
| D10 | Table-call parsing rejects valid coordinate expressions                                 | src/gpu/shader-patch.ts:113 (callArgs)    |     1 |     2 | medium   |
| D11 | Commented-out table calls can make shaderPatch throw                                    | src/gpu/shader-patch.ts:136 (withTables)  |     1 |     3 | medium   |
| D12 | Unbound shader parameters have different CPU and GPU defaults                           | src/gpu/shader-patch.ts:230 (shaderPatch) |     1 |     3 | medium   |
| D13 | Delayed voices can wrap their pass index after the base is clamped                      | src/gpu/columns.ts:51 (passBits)          |     1 |     1 | low      |
| D14 | Stand-in scoring counts hosted voices it has already removed                            | src/gpu/stand-in.ts:60 (standIn)          |     1 |     1 | low      |
| D15 | A failed kernel leaves reasons empty while all GPU channels are unavailable             | src/gpu/kernels.ts:92 (Kernels.choose)    |     1 |     2 | medium   |
| D16 | A stand-in can be selected even when its hosted values cannot fit.                      | src/gpu/kernels.ts:104 (Kernels.choose)   |     2 |     1 | medium   |
| D17 | A voice's first warning suppresses later warnings about different CPU fallback reasons. | src/gpu/reasons.ts:38 (Reasons.note)      |     3 |     1 | low      |
| D18 | Pending stand-ins leave missing GPU channels unexplained.                               | src/gpu/kernels.ts:92 (Kernels.choose)    |     3 |     1 | medium   |
| D19 | Kernels from superseded runner generations remain cached for the lifetime of the mix.   | src/gpu/kernels.ts:76 (Kernels.choose)    |     3 |     1 | medium   |
| D20 | Collecting compile diagnostics can replace the original pipeline error.                 | src/gpu/compile.ts:65 (compile)           |     3 |     1 | low      |
| D21 | The CPU patch drops scalar parameters supplied by prototype getters.                    | src/gpu/shader-patch.ts:229 (shaderPatch) |     3 |     1 | low      |
