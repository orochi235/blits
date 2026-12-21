# core.gpu.wgsl.authored: saturation

Repeated blind reviews of the area `core.gpu.wgsl.authored` (5 files, 830 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.07. `skulkr scour report core.gpu.wgsl.authored` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.18 |    $0.18 |     1.7 |
|   2 | codex  |        5 |   4 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.20 |    $0.08 |     1.8 |
|   3 | codex  |        5 |   4 |        9 |   7 |   2 |       17.2 |    8.2 |    49.5% | $0.20 |    $0.06 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |       27 |       45.3 |   18.3 |    38.5% |       – |
| all sources | Chao2     |         9 |       27 |        3.0 |   18.3 |    38.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Flat-start bezier curves can visibly stick to their origin                                                                    | src/gpu/wgsl/easing.ts:24 (blits_bezier)            |     – |     0 | low      |
| D2  | A completed tween can lose a representable target to intermediate overflow                                                    | src/gpu/wgsl/closed.ts:140 (closedWgsl)             |     – |     0 | low      |
| D3  | A tween can jump off its starting value on its release frame                                                                  | src/gpu/wgsl/closed.ts:140 (closedWgsl)             |     – |     0 | low      |
| D4  | Step easing can change a frame late at an exact step boundary                                                                 | src/gpu/wgsl/easing.ts:67 (blits_ease)              |     – |     0 | medium   |
| D5  | A near-critically damped spring can divide by zero on the GPU                                                                 | src/gpu/wgsl/closed.ts:44 (blits_closed_over)       |     – |     0 | low      |
| D6  | Coast settling derives speed from the rounded position and target                                                             | src/gpu/wgsl/closed.ts:61 (blits_closed_coast)      |     – |     0 | low      |
| D7  | Steps easing can advance a full step early on the GPU                                                                         | src/gpu/wgsl/easing.ts:71 (blits_ease)              |     – |     0 | medium   |
| D8  | A bounded glide can miss the settle threshold at release on the GPU                                                           | src/gpu/wgsl/closed.ts:90 (blits_closed_bound)      |     – |     0 | low      |
| D9  | A GPU spring can lose its starting value on its release frame                                                                 | src/gpu/wgsl/closed.ts:183 (closedWgsl)             |     – |     0 | low      |
| D10 | Scientific notation is rewritten as a helper reference                                                                        | src/gpu/wgsl/shader-scope.ts:5 (tokens)             |     – |     0 | medium   |
| D11 | A helper named params hides the runner's parameter reads                                                                      | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)       |     – |     0 | medium   |
| D12 | Namespacing a helper can invalidate WGSL attribute arguments                                                                  | src/gpu/wgsl/shader-scope.ts:49 (shaderScope)       |     – |     0 | low      |
| D13 | Rounded linear easing breakpoints can fire a jump early                                                                       | src/gpu/wgsl/easing.ts:51 (blits_ease_points)       |     – |     0 | low      |
| D14 | A flat cubic Bézier can amplify progress rounding near its midpoint                                                           | src/gpu/wgsl/easing.ts:25 (blits_bezier)            |     1 |     1 | low      |
| D15 | A glide can move backwards on its first GPU sample after release                                                              | src/gpu/wgsl/closed.ts:61 (blits_closed_coast)      |     – |     0 | low      |
| D16 | A bounded glide skips a hard stop that occurs at release                                                                      | src/gpu/wgsl/closed.ts:185 (closedWgsl)             |     – |     0 | medium   |
| D17 | A tween loses visible early progress when its remaining share rounds near one.                                                | src/gpu/wgsl/closed.ts:145 (closedWgsl)             |     – |     0 | low      |
| D18 | A helper constant named base reads the runner's buffer offset.                                                                | src/gpu/wgsl/shader-scope.ts:51 (shaderScope)       |     – |     0 | medium   |
| D19 | A shader-local struct named params is rewritten into voice parameter reads.                                                   | src/gpu/wgsl/source.ts:62 (prefixed)                |     – |     0 | medium   |
| D20 | A helper named like a table lookup is rejected even when it never reads the table.                                            | src/gpu/wgsl/shader-bindings.ts:54 (shaderBindings) |     – |     0 | medium   |
| D21 | Table calls reject a comparison against a texture-prefixed variable.                                                          | src/gpu/wgsl/source.ts:44 (callArgs)                |     – |     0 | medium   |
| D22 | Shader helpers reject reads from their own params argument.                                                                   | src/gpu/wgsl/shader-bindings.ts:53 (shaderBindings) |     – |     0 | medium   |
| D23 | A shader helper named params prevents documented scalar parameter reads from being bound.                                     | src/gpu/wgsl/shader-bindings.ts:66 (shaderBindings) |     – |     0 | low      |
| D24 | A bounded glide can lose a crossing selected by the CPU.                                                                      | src/gpu/wgsl/closed.ts:99 (blits_closed_bound)      |     – |     0 | low      |
| D25 | Reading a parameter named var can trigger the reserved-local error.                                                           | src/gpu/wgsl/shader-bindings.ts:96 (shaderBindings) |     – |     0 | medium   |
| D26 | Helpers reject local variables named params declared with an explicit address space.                                          | src/gpu/wgsl/shader-bindings.ts:78 (checkHelpers)   |     – |     0 | medium   |
| D27 | Helpers reject private module variables named params.                                                                         | src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)   |     – |     0 | medium   |
| D28 | Combining shader patches can produce conflicting module diagnostics.                                                          | src/gpu/wgsl/shader-scope.ts:16 (shaderDirectives)  |     – |     0 | medium   |
| D29 | A Unicode line separator can cause comment stripping to erase shader statements.                                              | src/gpu/wgsl/source.ts:10 (withoutComments)         |     – |     0 | low      |
| D30 | Helper types named after runner inputs are left unresolved in the shader body.                                                | src/gpu/wgsl/shader-scope.ts:81 (shaderScope)       |     – |     0 | medium   |
| D31 | A helper cannot read a field from its own module constant named params.                                                       | src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)   |     – |     0 | medium   |
| D32 | A local named blits_table shadows generated table lookups.                                                                    | src/gpu/wgsl/shader-bindings.ts:27 (withTables)     |     – |     0 | medium   |
| D33 | Parenthesizing subject or output receivers prevents their field bindings from being resolved.                                 | src/gpu/wgsl/source.ts:70 (prefixed)                |     – |     0 | medium   |
| D34 | Helper types named like runner inputs are not resolved when they appear inside array type declarations                        | src/gpu/wgsl/shader-scope.ts:96 (shaderScope)       |     – |     0 | medium   |
| D35 | Valid WGSL whitespace around a table call stops the call from being matched and bound to the table                            | src/gpu/wgsl/shader-bindings.ts:22 (withTables)     |     – |     0 | low      |
| D36 | Valid WGSL whitespace in a directive stops it from being recognized and hoisted, leaving module directives after declarations | src/gpu/wgsl/shader-scope.ts:20 (shaderDirectives)  |     – |     0 | low      |
| D37 | A local variable named vec2 makes a table-call coordinate comparison parse as an unclosed template, so the call is rejected   | src/gpu/wgsl/source.ts:54 (callArgs)                |     – |     0 | medium   |
| D38 | Helpers are rejected when they use an authored type constructor whose name matches a table name                               | src/gpu/wgsl/shader-bindings.ts:58 (checkHelpers)   |     – |     0 | low      |
| D39 | A comparison can prevent a parenthesized binding from being rewritten.                                                        | src/gpu/wgsl/source.ts:133 (constructorEnd)         |     1 |     2 | medium   |
| D40 | Binding a grouped receiver can merge it with a control keyword                                                                | src/gpu/wgsl/authored.ts:189 (boundMembers)         |     2 |     1 | medium   |
| D41 | Scoping helper names can corrupt a variable's address space                                                                   | src/gpu/wgsl/authored.ts:260 (scopedHelpers)        |     2 |     2 | medium   |
| D42 | Packing a nearly flat Bézier for the GPU can erase its midpoint offset                                                        | src/gpu/wgsl/easing.ts:35 (blits_bezier)            |     2 |     1 | low      |
| D43 | The overdamped spring loses position accuracy just above the series cutoff                                                    | src/gpu/wgsl/closed.ts:51 (blits_closed_over)       |     2 |     1 | low      |
| D44 | Authored shaders can reference kernel timing structs.                                                                         | src/gpu/wgsl/authored.ts:99 (ENGINE)                |     3 |     1 | low      |
| D45 | Table binding intercepts calls to an explicitly declared module helper.                                                       | src/gpu/wgsl/authored.ts:212 (boundBody)            |     3 |     1 | medium   |
| D46 | Deduplicating identical helpers makes their mutable state shared across patches.                                              | src/gpu/wgsl/authored.ts:328 (authored)             |     3 |     1 | medium   |
| D47 | A continuous linear easing ramp can become a discontinuous jump on the GPU.                                                   | src/gpu/wgsl/easing.ts:64 (blits_ease_points)       |     3 |     1 | low      |
