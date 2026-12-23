# core.gpu.wgsl.channels: saturation

Repeated blind reviews of the area `core.gpu.wgsl.channels` (6 files, 966 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next defect would cost about $0.41, over the limit of $0.36 (4× the $0.09 going rate). The next defect should cost about $0.41. `skulkr scour report core.gpu.wgsl.channels` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.44 |    $0.09 |     3.5 |
|   2 | codex  |        6 |   4 |       11 |  11 |   0 |       38.5 |   27.5 |    83.3% | $0.37 |    $0.07 |     4.0 |
|   3 | codex  |        8 |   4 |       16 |  14 |   2 |       48.7 |   32.7 |    68.1% | $0.64 |    $0.09 |     5.6 |
|   4 | codex  |        2 |   2 |       18 |  16 |   2 |       66.0 |   48.0 |    73.8% | $0.36 |    $0.10 |     2.2 |
|   5 | codex  |        3 |   2 |       20 |  17 |   3 |       58.5 |   38.5 |    67.9% | $0.39 |    $0.11 |     2.1 |
|   6 | codex  |        3 |   2 |       22 |  18 |   4 |       55.8 |   33.8 |    63.6% | $0.38 |    $0.12 |     2.0 |
|   7 | codex  |        3 |   0 |       22 |  17 |   3 |       63.3 |   41.3 |    55.4% | $0.37 |    $0.13 |     2.3 |
|   8 | codex  |        3 |   0 |       22 |  16 |   4 |       50.0 |   28.0 |    46.7% | $0.46 |    $0.16 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        6 |        6.8 |    0.8 |     9.5% |       – |
| all sources | Chao2     |        16 |       36 |        8.0 |   34.5 |    29.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Free blend folds discard reusable folded poses                                                        | src/gpu/wgsl/channels.ts:230 (blended)              |     – |     0 | medium   |
| D2  | Free blend interpolation mixes mode tags into coverage                                                | src/gpu/wgsl/channels.ts:201 (travel)               |     – |     0 | medium   |
| D3  | Opposite angles in a two-member role can rotate half a turn away from the CPU result                  | src/gpu/wgsl/channels.ts:122 (ruleOf)               |     3 |     1 | medium   |
| D4  | A valid high norm power overflows even when the result fits in f32                                    | src/gpu/wgsl/channels.ts:166 (ruleOf)               |     – |     0 | medium   |
| D5  | Very small positive angle turns are accepted as zero in WGSL                                          | src/gpu/wgsl/channels.ts:116 (ruleOf)               |     – |     0 | low      |
| D6  | Staggered shaders with an infinite duration receive an invalid phase                                  | src/gpu/wgsl/timing.ts:50 (blits_clock)             |     – |     0 | medium   |
| D7  | The exported compositing helpers can duplicate a generated WGSL function                              | src/gpu/wgsl/over.ts:17 (OVER_WGSL)                 |     – |     0 | medium   |
| D8  | A staggered subject can switch passes before its clock reaches the seam                               | src/gpu/wgsl/timing.ts:57 (blits_clock)             |     2 |     1 | low      |
| D9  | Compositing documentation directs hosts to double-encode sRGB render targets                          | src/gpu/wgsl/over.ts:6 (OVER_WGSL)                  |     – |     0 | medium   |
| D10 | Near-opposite hues can interpolate around opposite sides of the wheel                                 | src/gpu/wgsl/lch.ts:35 (blits_lerp_lch)             |     – |     0 | low      |
| D11 | Hard mix can round a component across its binary threshold                                            | src/gpu/wgsl/over.ts:93 (blits_axis)                |     2 |     1 | medium   |
| D12 | A full-weight minimum can round a small positive limit down to zero                                   | src/gpu/wgsl/channels.ts:150 (ruleOf)               |     – |     0 | low      |
| D13 | A delayed subject can start on the last key instead of the first                                      | src/gpu/wgsl/timing.ts:55 (blits_clock)             |     – |     0 | medium   |
| D14 | Ordered color roles skip the layer conversion between members                                         | src/gpu/wgsl/channels.ts:61 (roleLerpWgsl)          |     1 |     1 | medium   |
| D15 | Ordered blend stacks silently discard layers beyond their capacity on the GPU                         | src/gpu/wgsl/channels.ts:310 (blended)              |     – |     0 | low      |
| D16 | A staggered subject can show a frame before its delay expires                                         | src/gpu/wgsl/timing.ts:129 (blits_take)             |     – |     0 | low      |
| D17 | An empty stock vector makes the generated kernel invalid even when it folds other, non-empty channels | src/gpu/wgsl/channels.ts:179 (ruleOf)               |     – |     0 | low      |
| D18 | A fully weighted multiplier can turn a small nonzero factor into zero                                 | src/gpu/wgsl/channels.ts:80 (stock)                 |     – |     0 | low      |
| D19 | A staggered subject can still show the previous pass at an exact loop seam                            | src/gpu/wgsl/timing.ts:60 (blits_clock)             |     1 |     2 | medium   |
| D20 | A shader-local struct named params is rewritten into voice parameter reads.                           | src/gpu/wgsl/source.ts:62 (prefixed)                |     1 |     1 | medium   |
| D21 | A helper named like a table lookup is rejected even when it never reads the table.                    | src/gpu/wgsl/shader-bindings.ts:54 (shaderBindings) |     1 |     1 | low      |
| D22 | Ordered hue keys enter a role before their interpolated color is clipped.                             | src/gpu/wgsl/channels.ts:341 (travel)               |     1 |     1 | medium   |
| D23 | GPU color roles ignore a channel's replacement lerp.                                                  | src/gpu/wgsl/channels.ts:72 (roleLerpWgsl)          |     1 |     1 | medium   |
| D24 | GPU OKLCH travel holds the starting chroma when fading to transparency.                               | src/gpu/wgsl/lch.ts:37 (blits_lerp_lch)             |     2 |     1 | medium   |
| D25 | Ordered color roles interpolate tagged layers as negative coverage.                                   | src/gpu/wgsl/channels.ts:74 (roleLerpWgsl)          |     2 |     2 | medium   |
| D26 | Table calls reject a comparison against a texture-prefixed variable.                                  | src/gpu/wgsl/source.ts:44 (callArgs)                |     2 |     2 | medium   |
| D27 | Shader helpers reject reads from their own params argument.                                           | src/gpu/wgsl/shader-bindings.ts:53 (shaderBindings) |     2 |     1 | medium   |
| D28 | The GPU fold does not support a one-component stock numeric vector.                                   | src/gpu/wgsl/channels.ts:194 (ruleOf)               |     3 |     1 | low      |
| D29 | Numeric vectors have no documented GPU fold for min, norm, screen, or darken.                         | src/gpu/wgsl/channels.ts:203 (ruleOf)               |     3 |     1 | low      |
| D30 | The GPU uses stock fold arithmetic for extrema and blend channels whose arithmetic was customized.    | src/gpu/wgsl/channels.ts:201 (ruleOf)               |     3 |     1 | medium   |
| D31 | A shader helper named params prevents documented scalar parameter reads from being bound.             | src/gpu/wgsl/shader-bindings.ts:66 (shaderBindings) |     3 |     1 | low      |
| D32 | GPU ink roles can take the opposite hue arc for nearly complementary colors                           | src/gpu/wgsl/channels.ts:73 (roleLerpWgsl)          |     4 |     4 | medium   |
| D33 | Ordered GPU layers skip the white snap for folded free colors                                         | src/gpu/wgsl/channels.ts:442 (blended)              |     4 |     1 | medium   |
| D34 | Rounding near-opposite headings can reverse a role's visible direction                                | src/gpu/wgsl/channels.ts:152 (blits_role_turn)      |     5 |     4 | medium   |
| D35 | Large stagger offsets can erase the pass correction and leave the phase at zero                       | src/gpu/wgsl/timing.ts:93 (blits_clock)             |     5 |     2 | low      |
| D36 | Hard mix turns ordinary complementary inputs black on the GPU                                         | src/gpu/wgsl/over.ts:30 (AXES.hardMix)              |     6 |     2 | medium   |
| D37 | A frozen staggered subject reports clock hold time as its shader lag                                  | src/gpu/wgsl/timing.ts:196 (blits_take)             |     6 |     1 | medium   |
