# core.gpu.runner: saturation

Repeated blind reviews of the area `core.gpu.runner` (5 files, 694 lines) at the frozen commit
`45ae228a2f`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.95). The next defect should cost about $0.40. `skulkr ledger report core.gpu.runner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.36 |    $0.09 |     3.0 |
|   2 | codex  |        8 |   4 |       11 |  10 |   1 |       22.3 |   11.3 |    69.4% | $0.27 |    $0.06 |     2.3 |
|   3 | codex  |        7 |   4 |       16 |  15 |   0 |       86.0 |   70.0 |    77.8% | $0.30 |    $0.06 |     3.3 |
|   4 | codex  |        2 |   1 |       17 |  16 |   0 |      107.0 |   90.0 |    80.6% | $0.39 |    $0.08 |     1.8 |
|   5 | codex  |        4 |   2 |       19 |  17 |   1 |       73.4 |   54.4 |    75.1% | $0.64 |    $0.10 |     3.3 |
|   6 | codex  |        4 |   1 |       20 |  17 |   1 |       76.7 |   56.7 |    66.4% | $0.48 |    $0.12 |     2.3 |
|   7 | codex  |        3 |   3 |       23 |  20 |   1 |      104.4 |   81.4 |    70.3% | $0.42 |    $0.12 |     2.5 |
|   8 | codex  |        3 |   1 |       24 |  20 |   2 |      111.5 |   87.5 |    64.8% | $0.45 |    $0.14 |     2.8 |
|   9 | codex  |        4 |   1 |       25 |  19 |   3 |       78.5 |   53.5 |    53.8% | $0.37 |    $0.15 |     2.1 |
|  10 | codex  |        3 |   0 |       25 |  18 |   3 |       73.6 |   48.6 |    46.9% | $0.31 |    $0.16 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.2 |    0.2 |     3.6% |       – |
| all sources | Chao2     |        19 |       44 |       10.0 |   21.1 |    21.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                          | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Stock runner layouts remain cached after all their mixes close                                                 | src/gpu/runner.ts:32 (cachedRunner)            |     2 |     1 | medium   |
| D2  | Independently valid shader helpers can collide when combined                                                   | src/gpu/kernel.ts:102 (kernel)                 |     – |     0 | medium   |
| D3  | Whitespace around a WGSL member dot breaks shader field rewriting                                              | src/gpu/kernel.ts:50 (prefixed)                |     – |     0 | medium   |
| D4  | Table-call parsing rejects valid coordinate expressions                                                        | src/gpu/shader-patch.ts:113 (callArgs)         |     – |     0 | medium   |
| D5  | Commented-out table calls can make shaderPatch throw                                                           | src/gpu/shader-patch.ts:136 (withTables)       |     – |     0 | medium   |
| D6  | Unbound shader parameters have different CPU and GPU defaults                                                  | src/gpu/shader-patch.ts:230 (shaderPatch)      |     – |     0 | medium   |
| D7  | Delayed voices can wrap their pass index after the base is clamped                                             | src/gpu/columns.ts:51 (passBits)               |     3 |     1 | low      |
| D8  | The CPU patch drops scalar parameters supplied by prototype getters.                                           | src/gpu/shader-patch.ts:229 (shaderPatch)      |     – |     0 | low      |
| D9  | A table call can bind to an unrelated shader helper                                                            | src/gpu/shader-patch.ts:133 (withTables)       |     – |     0 | medium   |
| D10 | A parameter binding can shadow a shader helper                                                                 | src/gpu/kernel.ts:106 (kernel)                 |     – |     0 | medium   |
| D11 | CPU-only role leaders can change the layer order of a GPU channel                                              | src/gpu/kernel.ts:187 (kernel)                 |     – |     0 | high     |
| D12 | An ordinary struct member access can be rewritten as a runner field                                            | src/gpu/kernel.ts:54 (prefixed)                |     – |     0 | medium   |
| D13 | The table schema can be omitted even when `at` requires a table                                                | src/gpu/shader-patch.ts:43 (ShaderSpec.tables) |     2 |     1 | medium   |
| D14 | Overlapping write lists produce an invalid WGSL output struct                                                  | src/gpu/kernel.ts:130 (kernel)                 |     – |     0 | low      |
| D15 | Table lookup rewriting matches inside function names that have a Unicode prefix and corrupts those calls       | src/gpu/shader-patch.ts:123 (withTables)       |     – |     0 | low      |
| D16 | Generated scalar parameter names can collide with locals declared in a shader body                             | src/gpu/shader-patch.ts:196 (shaderPatch)      |     – |     0 | medium   |
| D17 | Runner cache is keyed by channel order, so it keeps a separate entry for every ordering of a patch's channels  | src/gpu/runner.ts:50 (cachedRunner)            |     – |     0 | low      |
| D18 | Two equally weighted opposite angles blend to different poses on CPU and GPU                                   | src/gpu/kernel.ts:194 (kernel)                 |     1 |     1 | medium   |
| D19 | A shader local named `base` shadows the generated table base, so a table lookup reads another voice's data     | src/gpu/shader-patch.ts:133 (withTables)       |     – |     0 | medium   |
| D20 | ShaderSpec types scalar parameters as always present even though the shader can leave them out                 | src/gpu/shader-patch.ts:35 (ShaderSpec)        |     2 |     1 | medium   |
| D21 | Per-voice table lookups cannot be called from shader helpers.                                                  | src/gpu/kernel.ts:97 (kernel)                  |     – |     0 | low      |
| D22 | The shader callback can change while the GPU continues to use the program captured from the original callback. | src/gpu/shader-patch.ts:202 (shaderPatch)      |     – |     0 | medium   |
| D23 | Applying the documented rest-value workaround changes the result of a role.                                    | src/gpu/shader-patch.ts:120 (shaderPatch)      |     – |     0 | medium   |
| D24 | The GPU misses stack overflow warnings for folded color contributions.                                         | src/gpu/kernel.ts:135 (kernel)                 |     1 |     3 | low      |
| D25 | Table bindings erase explicitly declared scalar parameters from the type.                                      | src/gpu/shader-patch.ts:15 (WithTables)        |     1 |     3 | low      |
| D26 | An ordered color role can lose its layer when given a folded color.                                            | src/gpu/kernel.ts:209 (kernel)                 |     1 |     1 | medium   |
| D27 | A scalar coordinate can select a different table cell in JavaScript and WGSL.                                  | src/gpu/shader-patch.ts:189 (shaderPatch)      |     1 |     1 | medium   |
| D28 | Equal scalar and table bindings can compare unequal only on the CPU                                            | src/gpu/shader-patch.ts:211 (shaderPatch)      |     2 |     1 | medium   |
| D29 | Shader extension directives are emitted after declarations                                                     | src/gpu/kernel.ts:126 (kernel)                 |     2 |     1 | low      |
| D30 | Valid Unicode field and parameter names are rejected before shader generation                                  | src/gpu/shader-patch.ts:112 (check)            |     2 |     1 | low      |
| D31 | Binding rewrites accesses to local structs that shadow the shader's inputs                                     | src/gpu/shader-patch.ts:172 (shaderPatch)      |     2 |     1 | low      |
| D32 | A shader helper named params interferes with scalar reads in the shader body.                                  | src/gpu/kernel.ts:113 (kernel)                 |     3 |     1 | low      |
| D33 | The runner cache retains every stock write-set variant for the lifetime of the mix.                            | src/gpu/runner.ts:38 (cachedRunner)            |     3 |     1 | low      |
| D34 | The kernel's identifier matcher rejects valid WGSL identifiers in non-ASCII scripts.                           | src/gpu/kernel.ts:53 (IDENT)                   |     3 |     1 | low      |
| D35 | Helper scoping can rewrite a numeric literal in otherwise valid WGSL.                                          | src/gpu/kernel.ts:110 (kernel)                 |     3 |     1 | low      |
| D36 | Shaders with conflicting diagnostic directives, merged into one shared kernel, make the whole kernel invalid   | src/gpu/kernel.ts:112 (kernel)                 |     4 |     3 | medium   |
| D37 | Parenthesized shader bindings are not rewritten, so they lose their generated field names                      | src/gpu/shader-patch.ts:173 (shaderPatch)      |     5 |     1 | medium   |
| D38 | The CPU shader callback can write to a scalar it is given, and the write leaks into later samples of the patch | src/gpu/shader-patch.ts:191 (shaderPatch)      |     5 |     2 | medium   |
| D39 | The CPU shader callback is not given the lag input that the shader documents, so it cannot read it             | src/gpu/shader-patch.ts:49 (ShaderSpec.at)     |     6 |     1 | medium   |
| D40 | Retired shaders keep increasing the subject buffer's required width                                            | src/gpu/bounds.ts:21 (overBinding)             |     – |     0 | medium   |
| D41 | The binding limit check can accept a stand-in kernel whose buffers do not fit                                  | src/gpu/bounds.ts:12 (overBinding)             |     7 |     1 | medium   |
| D42 | CPU and GPU table reads can select different texels at integer boundaries                                      | src/gpu/shader-patch.ts:183 (shaderPatch)      |     7 |     2 | medium   |
| D43 | Two voices of one shader share mutable WGSL scratch state                                                      | src/gpu/kernel.ts:135 (kernel)                 |     7 |     4 | medium   |
| D44 | Shader callbacks can read a binding the types promise even though its declaration is missing                   | src/gpu/shader-patch.ts:41 (ShaderSpec)        |     8 |     3 | medium   |
| D45 | A short loop loses its pass index after a long seek                                                            | src/gpu/columns.ts:60 (passBits)               |     9 |     2 | low      |
