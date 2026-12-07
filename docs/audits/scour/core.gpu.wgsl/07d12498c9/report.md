# core.gpu.wgsl: saturation

Repeated blind reviews of the area `core.gpu.wgsl` (7 files, 820 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.gpu.wgsl` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.42 |    $0.05 |     2.3 |
|   2 | codex  |        9 |   5 |       14 |  10 |   4 |       20.3 |    6.3 |    30.9% | $0.34 |    $0.05 |     2.6 |
|   3 | codex  |       11 |   3 |       17 |   9 |   4 |       23.8 |    6.8 |    21.5% | $0.37 |    $0.07 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       23.8 |    6.8 |    21.5% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    6.8 |    21.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                         | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | Free blend folds discard reusable folded poses                                       | src/gpu/wgsl/channels.ts:230 (blended)        |     1 |     3 | medium   |
| D2  | Free blend interpolation mixes mode tags into coverage                               | src/gpu/wgsl/channels.ts:201 (travel)         |     1 |     2 | medium   |
| D3  | Opposite angles in a two-member role can rotate half a turn away from the CPU result | src/gpu/wgsl/channels.ts:122 (ruleOf)         |     1 |     3 | medium   |
| D4  | A valid high norm power overflows even when the result fits in f32                   | src/gpu/wgsl/channels.ts:166 (ruleOf)         |     1 |     3 | medium   |
| D5  | Very small positive angle turns are accepted as zero in WGSL                         | src/gpu/wgsl/channels.ts:116 (ruleOf)         |     1 |     1 | low      |
| D6  | Flat-start bezier curves can visibly stick to their origin                           | src/gpu/wgsl/easing.ts:24 (blits_bezier)      |     1 |     3 | low      |
| D7  | A completed tween can lose a representable target to intermediate overflow           | src/gpu/wgsl/closed.ts:140 (closedWgsl)       |     1 |     1 | low      |
| D8  | Staggered shaders with an infinite duration receive an invalid phase                 | src/gpu/wgsl/timing.ts:50 (blits_clock)       |     1 |     1 | medium   |
| D9  | The exported compositing helpers can duplicate a generated WGSL function             | src/gpu/wgsl/over.ts:17 (OVER_WGSL)           |     1 |     1 | medium   |
| D10 | A tween can jump off its starting value on its release frame                         | src/gpu/wgsl/closed.ts:140 (closedWgsl)       |     2 |     1 | low      |
| D11 | A staggered subject can switch passes before its clock reaches the seam              | src/gpu/wgsl/timing.ts:57 (blits_clock)       |     2 |     2 | low      |
| D12 | Step easing can change a frame late at an exact step boundary                        | src/gpu/wgsl/easing.ts:67 (blits_ease)        |     2 |     2 | low      |
| D13 | A near-critically damped spring can divide by zero on the GPU                        | src/gpu/wgsl/closed.ts:44 (blits_closed_over) |     2 |     2 | low      |
| D14 | Compositing documentation directs hosts to double-encode sRGB render targets         | src/gpu/wgsl/over.ts:6 (OVER_WGSL)            |     2 |     1 | medium   |
| D15 | Near-opposite hues can interpolate around opposite sides of the wheel                | src/gpu/wgsl/lch.ts:35 (blits_lerp_lch)       |     3 |     1 | low      |
| D16 | Hard mix can round a component across its binary threshold                           | src/gpu/wgsl/over.ts:93 (blits_axis)          |     3 |     1 | low      |
| D17 | A full-weight minimum can round a small positive limit down to zero                  | src/gpu/wgsl/channels.ts:150 (ruleOf)         |     3 |     1 | low      |
