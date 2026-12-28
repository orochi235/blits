# core.gpu.side: saturation

Repeated blind reviews of the area `core.gpu.side` (4 files, 984 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D45 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.47. `skulkr ledger report core.gpu.side` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.20 |    $0.02 |     1.7 |
|   2 | codex  |       14 |   7 |       17 |  10 |   7 |       20.6 |    3.6 |    17.4% | $0.23 |    $0.03 |     2.1 |
|   3 | codex  |       11 |   3 |       20 |  11 |   3 |       33.4 |   13.4 |    24.7% | $0.23 |    $0.03 |     2.1 |
|   4 | codex  |        8 |   6 |       26 |  17 |   3 |       62.1 |   36.1 |    36.2% | $0.49 |    $0.04 |     2.8 |
|   5 | codex  |       10 |   4 |       30 |  19 |   5 |       58.9 |   28.9 |    34.3% | $0.50 |    $0.05 |     2.8 |
|   6 | codex  |       10 |   3 |       33 |  19 |   6 |       58.1 |   25.1 |    29.1% | $0.53 |    $0.07 |     2.9 |
|   7 | codex  |        7 |   1 |       34 |  19 |   6 |       59.8 |   25.8 |    26.9% | $0.43 |    $0.08 |     1.9 |
|   8 | codex  |        9 |   0 |       34 |  17 |   7 |       52.1 |   18.1 |    21.4% | $0.38 |    $0.09 |     2.0 |
|   9 | codex  |        7 |   3 |       37 |  20 |   7 |       62.4 |   25.4 |    24.5% | $0.42 |    $0.09 |     2.7 |
|  10 | codex  |        9 |   9 |       46 |  29 |   7 |      100.1 |   54.1 |    32.8% | $0.36 |    $0.08 |     2.3 |
|  11 | codex  |        7 |   3 |       49 |  28 |  11 |       81.4 |   32.4 |    28.5% | $0.39 |    $0.08 |     2.5 |
|  12 | codex  |        5 |   0 |       49 |  27 |   8 |       90.8 |   41.8 |    26.7% | $0.31 |    $0.09 |     1.8 |
|  13 | codex  |        6 |   1 |       50 |  27 |   8 |       92.1 |   42.1 |    25.2% | $0.27 |    $0.09 |     1.7 |
|  14 | codex  |        7 |   0 |       50 |  25 |   9 |       82.2 |   32.2 |    21.7% | $0.41 |    $0.10 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       18.0 |    5.0 |    12.3% |       – |
| all sources | Chao2     |        14 |       50 |       14.0 |   32.2 |    21.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                  | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | Small subject lists leave most subjects out of the twin check                                                      | src/gpu/twins.ts:28 (sample)                           |     1 |     3 | medium   |
| D2  | The twin check misses non-finite disagreements                                                                     | src/gpu/twins.ts:53 (compare)                          |     1 |     3 | medium   |
| D3  | A refold in the current frame can leave readback on the superseded fold                                            | src/gpu/readback.ts:188 (read)                         |     1 |     2 | medium   |
| D4  | Closing a mix leaves its GPU side subscribed for the lifetime of a shared device                                   | src/gpu/side.ts:106 (GpuSide constructor)              |     1 |     3 | medium   |
| D5  | Ready can reject for a kernel the current fold no longer needs                                                     | src/gpu/side.ts:136 (ready)                            |     1 |     3 | medium   |
| D6  | The WebGPU device interface rejects the browser device it documents                                                | src/gpu/webgpu.ts:72 (GpuDevice.createBindGroupLayout) |     1 |     2 | medium   |
| D7  | An intervening frame with no GPU output can leave old readback visible                                             | src/gpu/side.ts:238 (refresh)                          |     1 |     3 | medium   |
| D8  | A rejected kernel can leave CPU fallback with no reason                                                            | src/gpu/side.ts:273 (dispatch)                         |     1 |     1 | low      |
| D9  | Twin checks conflate discrepancies from different runners                                                          | src/gpu/twins.ts:41 (compare)                          |     1 |     9 | low      |
| D10 | A read can deliver values after close while its result is still pending                                            | src/gpu/readback.ts:200 (read)                         |     1 |     1 | low      |
| D11 | An oversized read destination is returned as a different array                                                     | src/gpu/readback.ts:211 (Readback.take)                |     2 |     1 | low      |
| D12 | A skipped copy can make an unrelated channel return stale values                                                   | src/gpu/readback.ts:171 (Readback.turn)                |     2 |     1 | low      |
| D13 | Invalid read names accumulate while nothing folds                                                                  | src/gpu/side.ts:190 (GpuSide.read)                     |     2 |     2 | low      |
| D14 | A refused twin map permanently consumes the runner's check                                                         | src/gpu/twins.ts:87 (Twins.after)                      |     2 |     1 | low      |
| D15 | Closing during compilation can repopulate the cleared kernel cache                                                 | src/gpu/side.ts:120 (GpuSide.close)                    |     2 |     1 | medium   |
| D16 | A fold can mark voices as seen and cache the frame before submission fails                                         | src/gpu/side.ts:232 (GpuSide.refresh)                  |     2 |     1 | medium   |
| D17 | A retired shader's subject fields can force every later channel onto the CPU                                       | src/gpu/side.ts:260 (GpuSide.dispatch)                 |     2 |     1 | medium   |
| D18 | Mutating a returned array can corrupt the source of subsequent reads.                                              | src/gpu/readback.ts:337 (Readback.copy)                |     3 |     1 | medium   |
| D19 | Repeated on-demand reads can allocate unbounded staging buffers when the GPU falls behind.                         | src/gpu/readback.ts:193 (Readback.read)                |     3 |     1 | medium   |
| D20 | Development twin sampling runs unrelated CPU patch side effects.                                                   | src/gpu/twins.ts:35 (sample)                           |     3 |     1 | medium   |
| D21 | A fold failure makes read throw synchronously instead of returning a rejected promise                              | src/gpu/side.ts:216 (GpuSide.read)                     |     4 |     4 | medium   |
| D22 | Twin checks leave their staging buffers alive after close                                                          | src/gpu/twins.ts:78 (compare)                          |     4 |     5 | medium   |
| D23 | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                 | src/gpu/twins.ts:128 (Twins.after)                     |     4 |     5 | low      |
| D24 | Device loss destroys staged stagger codes, which breaks the loss contract                                          | src/gpu/side.ts:150 (GpuSide.release)                  |     4 |     1 | low      |
| D25 | Registry listeners are told about a GPU mix before its side and close handler exist                                | src/gpu/engine.ts:40 (gpu.create)                      |     4 |     1 | medium   |
| D26 | Clearing the subjects leaves ready waiting on a kernel that is no longer needed                                    | src/gpu/side.ts:278 (GpuSide.dispatch)                 |     4 |     1 | low      |
| D27 | After device loss the closed GPU side keeps its working buffers and compiled kernels                               | src/gpu/side.ts:123 (GpuSide.lost)                     |     5 |     2 | medium   |
| D28 | Frames that never dispatch still advance per-subject signal time                                                   | src/gpu/side.ts:283 (GpuSide.dispatch)                 |     5 |     2 | medium   |
| D29 | Closing a GPU mix makes gpuOf throw for a mix the GPU engine made                                                  | src/gpu/engine.ts:45 (gpu)                             |     5 |     1 | low      |
| D30 | The documented device request dereferences an adapter that can be null                                             | src/gpu/engine.ts:21 (GpuOptions)                      |     5 |     1 | low      |
| D31 | A close that is refused while a read is in progress still tears down the GPU side                                  | src/gpu/engine.ts:43 (gpu)                             |     6 |     3 | medium   |
| D32 | A failed first read stays cached, so later reads keep failing after the staging slot recovers                      | src/gpu/readback.ts:193 (Readback.read)                |     6 |     2 | medium   |
| D33 | GPU weight callbacks run during a fold can change the mix while the fold is in progress                            | src/gpu/side.ts:283 (GpuSide.dispatch)                 |     6 |     2 | medium   |
| D34 | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked | src/gpu/twins.ts:126 (Twins.after)                     |     7 |     1 | low      |
| D35 | Retired shaders keep increasing the subject buffer's required width                                                | src/gpu/bounds.ts:21 (overBinding)                     |     – |     0 | medium   |
| D36 | After a failed prefetch, the first later read returns null even though the current fold could be copied            | src/gpu/readback.ts:365 (Readback.copy)                |     9 |     1 | medium   |
| D37 | Closing the GPU side while subject fields are being collected leaves newly created GPU resources behind            | src/gpu/side.ts:424 (GpuSide.dispatch)                 |     9 |     1 | medium   |
| D38 | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped         | src/gpu/twins.ts:173 (Twins.after)                     |     9 |     1 | low      |
| D39 | A voice's first warning suppresses later warnings about different CPU fallback reasons.                            | src/gpu/reasons.ts:38 (Reasons.note)                   |     – |     0 | low      |
| D40 | GPU reasons list channels that the GPU is still folding                                                            | src/gpu/reasons.ts:30 (Reasons.note)                   |     – |     0 | medium   |
| D41 | A failed fold can leak an earlier frame's values into the next successful read                                     | src/gpu/side.ts:287 (GpuSide.refresh)                  |    10 |     1 | medium   |
| D42 | A read can reuse a copy older than the previous fold even when staging is free                                     | src/gpu/readback.ts:195 (Readback.read)                |    10 |     3 | medium   |
| D43 | Changing subject lists repeatedly bypasses the readback staging limit                                              | src/gpu/readback.ts:202 (Readback.read)                |    10 |     4 | medium   |
| D44 | Clearing the subject list retains full-size CPU readback arrays                                                    | src/gpu/readback.ts:267 (Readback.forget)              |    10 |     1 | medium   |
| D45 | GPU stack diagnostics allocate a staging buffer for every fold while maps lag                                      | src/gpu/stack-warnings.ts:20 (StackWarnings.after)     |    10 |     5 | medium   |
| D46 | A stand-in kernel can exceed the device buffer limit after a relist                                                | src/gpu/side.ts:348 (GpuSide.dispatch)                 |    10 |     5 | medium   |
| D47 | Ready can still reject after the mix no longer needs the failed kernel                                             | src/gpu/side.ts:322 (GpuSide.dispatch)                 |    10 |     5 | medium   |
| D48 | Different channel lists can suppress each other's fallback warning                                                 | src/gpu/reasons.ts:37 (Reasons.note)                   |    10 |     3 | low      |
| D49 | A stack diagnostic read failure escapes as an unhandled rejection                                                  | src/gpu/stack-warnings.ts:32 (StackWarnings.after)     |    10 |     1 | low      |
| D50 | Readback can return a fold from discarded history several frames after a rewind                                    | src/gpu/readback.ts:166 (Readback.turn)                |    11 |     1 | medium   |
| D51 | A failed fold can overwrite the last fold's CPU reasons                                                            | src/gpu/side.ts:321 (GpuSide.dispatch)                 |    11 |     1 | low      |
| D52 | Closing the GPU side from a weight callback still starts kernel compilation                                        | src/gpu/side.ts:317 (GpuSide.dispatch)                 |    11 |     2 | medium   |
| D53 | Equivalent CPU fallback warnings accumulate for different orders of the same writes                                | src/gpu/reasons.ts:37 (Reasons.note)                   |    13 |     2 | low      |
