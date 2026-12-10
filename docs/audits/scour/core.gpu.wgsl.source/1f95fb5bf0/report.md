# core.gpu.wgsl.source: saturation

Repeated blind reviews of the area `core.gpu.wgsl.source` (5 files, 568 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report core.gpu.wgsl.source` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   6 |        9 |   9 |   0 |          – |      – |        – | $0.25 |    $0.03 |     3.4 |
|   2 | codex  |        7 |   1 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.22 |    $0.04 |     3.1 |
|   3 | codex  |        6 |   3 |       15 |   8 |   7 |       18.0 |    3.0 |    19.4% | $0.20 |    $0.04 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       24 |       29.0 |    5.0 |    20.2% |       – |
| all sources | Chao2     |         6 |       24 |        3.0 |    5.0 |    20.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                               | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Flat-start bezier curves can visibly stick to their origin                                    | src/gpu/wgsl/easing.ts:24 (blits_bezier)            |     – |     0 | low      |
| D2  | A completed tween can lose a representable target to intermediate overflow                    | src/gpu/wgsl/closed.ts:140 (closedWgsl)             |     – |     0 | low      |
| D3  | A tween can jump off its starting value on its release frame                                  | src/gpu/wgsl/closed.ts:140 (closedWgsl)             |     – |     0 | low      |
| D4  | Step easing can change a frame late at an exact step boundary                                 | src/gpu/wgsl/easing.ts:67 (blits_ease)              |     1 |     2 | medium   |
| D5  | A near-critically damped spring can divide by zero on the GPU                                 | src/gpu/wgsl/closed.ts:44 (blits_closed_over)       |     – |     0 | low      |
| D6  | Coast settling derives speed from the rounded position and target                             | src/gpu/wgsl/closed.ts:61 (blits_closed_coast)      |     – |     0 | low      |
| D7  | Steps easing can advance a full step early on the GPU                                         | src/gpu/wgsl/easing.ts:71 (blits_ease)              |     2 |     1 | medium   |
| D8  | A bounded glide can miss the settle threshold at release on the GPU                           | src/gpu/wgsl/closed.ts:90 (blits_closed_bound)      |     – |     0 | low      |
| D9  | A GPU spring can lose its starting value on its release frame                                 | src/gpu/wgsl/closed.ts:183 (closedWgsl)             |     – |     0 | low      |
| D10 | Scientific notation is rewritten as a helper reference                                        | src/gpu/wgsl/shader-scope.ts:5 (tokens)             |     – |     0 | medium   |
| D11 | A helper named params hides the runner's parameter reads                                      | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)       |     – |     0 | medium   |
| D12 | Namespacing a helper can invalidate WGSL attribute arguments                                  | src/gpu/wgsl/shader-scope.ts:49 (shaderScope)       |     – |     0 | low      |
| D13 | Rounded linear easing breakpoints can fire a jump early                                       | src/gpu/wgsl/easing.ts:51 (blits_ease_points)       |     1 |     1 | low      |
| D14 | A flat cubic Bézier can amplify progress rounding near its midpoint                           | src/gpu/wgsl/easing.ts:25 (blits_bezier)            |     – |     0 | low      |
| D15 | A glide can move backwards on its first GPU sample after release                              | src/gpu/wgsl/closed.ts:61 (blits_closed_coast)      |     – |     0 | low      |
| D16 | A bounded glide skips a hard stop that occurs at release                                      | src/gpu/wgsl/closed.ts:185 (closedWgsl)             |     – |     0 | medium   |
| D17 | A tween loses visible early progress when its remaining share rounds near one.                | src/gpu/wgsl/closed.ts:145 (closedWgsl)             |     – |     0 | low      |
| D18 | A helper constant named base reads the runner's buffer offset.                                | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)       |     – |     0 | medium   |
| D19 | A shader-local struct named params is rewritten into voice parameter reads.                   | src/gpu/wgsl/source.ts:62 (prefixed)                |     – |     0 | medium   |
| D20 | A helper named like a table lookup is rejected even when it never reads the table.            | src/gpu/wgsl/shader-bindings.ts:54 (shaderBindings) |     2 |     2 | medium   |
| D21 | Table calls reject a comparison against a texture-prefixed variable.                          | src/gpu/wgsl/source.ts:44 (callArgs)                |     1 |     2 | medium   |
| D22 | Shader helpers reject reads from their own params argument.                                   | src/gpu/wgsl/shader-bindings.ts:53 (shaderBindings) |     – |     0 | medium   |
| D23 | A shader helper named params prevents documented scalar parameter reads from being bound.     | src/gpu/wgsl/shader-bindings.ts:66 (shaderBindings) |     – |     0 | low      |
| D24 | A bounded glide can lose a crossing selected by the CPU.                                      | src/gpu/wgsl/closed.ts:99 (blits_closed_bound)      |     1 |     1 | low      |
| D25 | Reading a parameter named var can trigger the reserved-local error.                           | src/gpu/wgsl/shader-bindings.ts:96 (shaderBindings) |     1 |     2 | medium   |
| D26 | Helpers reject local variables named params declared with an explicit address space.          | src/gpu/wgsl/shader-bindings.ts:78 (checkHelpers)   |     1 |     2 | medium   |
| D27 | Helpers reject private module variables named params.                                         | src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)   |     1 |     2 | medium   |
| D28 | Combining shader patches can produce conflicting module diagnostics.                          | src/gpu/wgsl/shader-scope.ts:16 (shaderDirectives)  |     1 |     2 | medium   |
| D29 | A Unicode line separator can cause comment stripping to erase shader statements.              | src/gpu/wgsl/source.ts:10 (withoutComments)         |     1 |     1 | low      |
| D30 | Helper types named after runner inputs are left unresolved in the shader body.                | src/gpu/wgsl/shader-scope.ts:81 (shaderScope)       |     2 |     1 | medium   |
| D31 | A helper cannot read a field from its own module constant named params.                       | src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)   |     3 |     1 | medium   |
| D32 | A local named blits_table shadows generated table lookups.                                    | src/gpu/wgsl/shader-bindings.ts:27 (withTables)     |     3 |     1 | medium   |
| D33 | Parenthesizing subject or output receivers prevents their field bindings from being resolved. | src/gpu/wgsl/source.ts:70 (prefixed)                |     3 |     1 | medium   |
