# core.gpu.wgsl.closed: saturation

Repeated blind reviews of the area `core.gpu.wgsl.closed` (3 files, 335 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.2%). The next defect should cost about $0.14. `skulkr scour report core.gpu.wgsl.closed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   7 |        8 |   8 |   0 |          – |      – |        – | $0.22 |    $0.03 |     2.7 |
|   2 | codex  |        6 |   1 |       10 |   6 |   4 |       12.3 |    2.3 |    18.4% | $0.22 |    $0.04 |     2.5 |
|   3 | codex  |        4 |   1 |       11 |   6 |   3 |       15.0 |    4.0 |    22.2% | $0.23 |    $0.06 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        11 |       18 |       23.8 |    5.8 |    19.2% |       – |
| all sources | Chao2     |        11 |       18 |        3.0 |    5.8 |    19.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                         | where                                          | first | codex | severity |
|-----|--------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Flat-start bezier curves can visibly stick to their origin                     | src/gpu/wgsl/easing.ts:24 (blits_bezier)       |     2 |     1 | low      |
| D2  | A completed tween can lose a representable target to intermediate overflow     | src/gpu/wgsl/closed.ts:140 (closedWgsl)        |     – |     0 | low      |
| D3  | A tween can jump off its starting value on its release frame                   | src/gpu/wgsl/closed.ts:140 (closedWgsl)        |     – |     0 | low      |
| D4  | Step easing can change a frame late at an exact step boundary                  | src/gpu/wgsl/easing.ts:67 (blits_ease)         |     1 |     1 | medium   |
| D5  | A near-critically damped spring can divide by zero on the GPU                  | src/gpu/wgsl/closed.ts:44 (blits_closed_over)  |     – |     0 | low      |
| D6  | Coast settling derives speed from the rounded position and target              | src/gpu/wgsl/closed.ts:61 (blits_closed_coast) |     – |     0 | low      |
| D7  | Steps easing can advance a full step early on the GPU                          | src/gpu/wgsl/easing.ts:71 (blits_ease)         |     – |     0 | low      |
| D8  | A bounded glide can miss the settle threshold at release on the GPU            | src/gpu/wgsl/closed.ts:90 (blits_closed_bound) |     – |     0 | low      |
| D9  | A GPU spring can lose its starting value on its release frame                  | src/gpu/wgsl/closed.ts:183 (closedWgsl)        |     – |     0 | low      |
| D10 | Scientific notation is rewritten as a helper reference                         | src/gpu/wgsl/shader-scope.ts:5 (tokens)        |     1 |     3 | medium   |
| D11 | A helper named params hides the runner's parameter reads                       | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)  |     1 |     2 | medium   |
| D12 | Namespacing a helper can invalidate WGSL attribute arguments                   | src/gpu/wgsl/shader-scope.ts:49 (shaderScope)  |     1 |     2 | low      |
| D13 | Rounded linear easing breakpoints can fire a jump early                        | src/gpu/wgsl/easing.ts:51 (blits_ease_points)  |     1 |     1 | low      |
| D14 | A flat cubic Bézier can amplify progress rounding near its midpoint            | src/gpu/wgsl/easing.ts:25 (blits_bezier)       |     1 |     2 | low      |
| D15 | A glide can move backwards on its first GPU sample after release               | src/gpu/wgsl/closed.ts:61 (blits_closed_coast) |     1 |     1 | low      |
| D16 | A bounded glide skips a hard stop that occurs at release                       | src/gpu/wgsl/closed.ts:185 (closedWgsl)        |     1 |     3 | medium   |
| D17 | A tween loses visible early progress when its remaining share rounds near one. | src/gpu/wgsl/closed.ts:145 (closedWgsl)        |     2 |     1 | low      |
| D18 | A helper constant named base reads the runner's buffer offset.                 | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)  |     3 |     1 | medium   |
