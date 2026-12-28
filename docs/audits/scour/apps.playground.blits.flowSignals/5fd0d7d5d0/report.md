# apps.playground.blits.flowSignals: saturation

Repeated blind reviews of the area `apps.playground.blits.flowSignals` (4 files, 801 lines) at the frozen commit
`5fd0d7d5d0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D81 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report apps.playground.blits.flowSignals` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.24 |    $0.02 |     2.2 |
|   2 | codex  |        9 |   2 |       14 |   7 |   7 |       15.8 |    1.8 |    11.1% | $0.26 |    $0.04 |     2.3 |
|   3 | codex  |        9 |   2 |       16 |   8 |   2 |       26.7 |   10.7 |    21.3% | $0.26 |    $0.05 |     2.2 |
|   4 | codex  |        6 |   6 |       22 |  14 |   2 |       58.8 |   36.8 |    35.5% | $0.52 |    $0.06 |     3.5 |
|   5 | codex  |        6 |   4 |       26 |  16 |   4 |       51.6 |   25.6 |    33.9% | $0.52 |    $0.07 |     2.9 |
|   6 | codex  |        5 |   4 |       30 |  20 |   3 |       85.6 |   55.6 |    40.1% | $0.50 |    $0.08 |     2.9 |
|   7 | codex  |        8 |   2 |       33 |  20 |   5 |       67.3 |   34.3 |    33.6% | $0.52 |    $0.09 |     3.3 |
|   8 | codex  |        7 |   1 |       35 |  21 |   5 |       73.6 |   38.6 |    32.2% | $0.47 |    $0.09 |     2.5 |
|   9 | codex  |        4 |   4 |       39 |  25 |   5 |       94.6 |   55.6 |    36.6% | $0.41 |    $0.09 |     2.5 |
|  10 | codex  |        4 |   2 |       41 |  25 |   7 |       81.2 |   40.2 |    34.1% | $0.42 |    $0.10 |     2.4 |
|  11 | codex  |        6 |   3 |       44 |  26 |   8 |       82.4 |   38.4 |    32.7% | $0.49 |    $0.10 |     3.4 |
|  12 | codex  |        5 |   2 |       46 |  27 |   8 |       87.8 |   41.8 |    32.0% | $0.36 |    $0.11 |     2.3 |
|  13 | codex  |        4 |   2 |       48 |  29 |   7 |      103.5 |   55.5 |    33.2% | $0.32 |    $0.11 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       25.8 |   12.8 |    30.9% |       – |
| all sources | Chao2     |        13 |       48 |       13.0 |   55.5 |    33.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                    | where                                                                                              | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A class's own receiver prevents a self-contained signal from being wired                                  | apps/playground/src/blits/ast.ts:118 (freeReferences)                                              |     1 |     3 | low      |
| D2  | Inline pointer weights lose ball-change invalidation                                                      | apps/playground/src/blits/expr.ts:124 (compileIn)                                                  |     1 |     1 | medium   |
| D3  | A throwing input getter escapes the compiler's error handling                                             | apps/playground/src/blits/expr.ts:124 (compileIn)                                                  |     1 |     3 | low      |
| D4  | A thrown Error can send a non-text value to the editor                                                    | apps/playground/src/blits/expr.ts:49 (message)                                                     |     1 |     2 | low      |
| D5  | An authored fit cannot request the engine's unlimited overrun                                             | apps/playground/src/blits/expr.ts:217 (fitPlanOf)                                                  |     1 |     3 | medium   |
| D6  | A custom fit can corrupt the claims even when the plan falls back                                         | apps/playground/src/blits/expr.ts:235 (compileFit)                                                 |     1 |     3 | medium   |
| D7  | The flow drops level edges through simple helper aliases                                                  | apps/playground/src/blits/flowSignals.ts:158 (Builder.signal)                                      |     1 |     3 | medium   |
| D8  | A plain argument expression can hide a statically named level                                             | apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)                                          |     1 |     2 | medium   |
| D9  | Reusable signals that use structuredClone lose their output port                                          | apps/playground/src/blits/flowSignals.ts:187 (Builder.signal)                                      |     1 |     1 | low      |
| D10 | Whitespace in string literals changes when shown in flow labels                                           | apps/playground/src/blits/flowSignals.ts:70 (clip)                                                 |     1 |     1 | low      |
| D11 | Fit previews fail to extract the body of a parenthesized callback                                         | apps/playground/src/blits/params.ts:114 (fitText)                                                  |     1 |     1 | low      |
| D12 | An expression that failed to compile can still be wired into another weight                               | apps/playground/src/blits/flowSignals.ts:234 (Builder.field)                                       |     1 |     3 | medium   |
| D13 | Syntax errors after a valid new.target are reported on the wrong line.                                    | apps/playground/src/blits/expr.ts:72 (syntaxLineOf)                                                |     2 |     1 | low      |
| D14 | Voice parameters omit keyframe easing overrides.                                                          | apps/playground/src/blits/params.ts:36 (patchParams)                                               |     2 |     1 | low      |
| D15 | Reusing a signal that captures a private field produces invalid source                                    | apps/playground/src/blits/ast.ts:89 (freeReferences)                                               |     3 |     1 | low      |
| D16 | The flow shows a frame-gap step override as a zero-millisecond interval                                   | apps/playground/src/blits/params.ts:139 (voiceParams)                                              |     3 |     1 | low      |
| D17 | Nested bindings hide external dependencies when the flow extracts a signal                                | apps/playground/src/blits/ast.ts:64 (freeOf)                                                       |     – |     0 | medium   |
| D18 | Compiled expressions fail to track inputs read through level aliases.                                     | apps/playground/src/blits/expr.ts:155 (levelsReadBy)                                               |     – |     0 | medium   |
| D19 | A throwing plan getter bypasses the fit fallback.                                                         | apps/playground/src/blits/expr.ts:182 (compileFit)                                                 |     – |     0 | low      |
| D20 | Malformed fit plans pass validation and produce invalid span timings.                                     | apps/playground/src/blits/expr.ts:162 (isPlan)                                                     |     – |     0 | medium   |
| D21 | An exception while describing an error can abort expression evaluation.                                   | apps/playground/src/blits/expr.ts:46 (message)                                                     |     – |     0 | low      |
| D22 | A custom pointer easing can throw outside expression fault handling.                                      | apps/playground/src/blits/expr.ts:99 (compileIn)                                                   |     – |     0 | medium   |
| D23 | Accessing a function's constructor property can throw outside expression fault handling.                  | apps/playground/src/blits/expr.ts:96 (compileIn)                                                   |     – |     0 | low      |
| D24 | A custom span fit returning undefined throws outside the expression fault handler                         | apps/playground/src/blits/expr.ts:123 (compileFit)                                                 |     – |     0 | medium   |
| D25 | Formatting an error can throw out of the expression fault handler.                                        | apps/playground/src/blits/expr.ts:43 (message)                                                     |     – |     0 | medium   |
| D26 | A SyntaxError during expression evaluation loses its author line                                          | apps/playground/src/blits/expr.ts:76 (compileIn)                                                   |     – |     0 | low      |
| D27 | Inline level reads lose input tracking.                                                                   | apps/playground/src/blits/expr.ts:94 (compileIn)                                                   |     – |     0 | medium   |
| D28 | A rejected async expression escapes the playground's fault handling.                                      | apps/playground/src/blits/expr.ts:79 (compileIn), apps/playground/src/blits/expr.ts:86 (compileIn) |     – |     0 | low      |
| D29 | A callback-local level function is drawn as a composition level                                           | apps/playground/src/blits/flowSignals.ts:103 (Builder.signal)                                      |     – |     0 | medium   |
| D30 | Parenthesizing a signal's callee hides the operator in the flow                                           | apps/playground/src/blits/flowSignals.ts:20 (calleeOf)                                             |     – |     0 | low      |
| D31 | Strict-mode syntax errors can still produce wireable weight nodes                                         | apps/playground/src/blits/flowSignals.ts:47 (parse)                                                |     – |     0 | low      |
| D32 | A nested share signal cannot be wired from the flow                                                       | apps/playground/src/blits/flowSignals.ts:8 (OPS)                                                   |     – |     0 | low      |
| D33 | Parenthesizing a literal level argument hides its dependency in the flow diagram.                         | apps/playground/src/blits/flowSignals.ts:29 (levelNameOf)                                          |     – |     0 | low      |
| D34 | Signal calls that use standard JavaScript globals cannot be wired to another weight.                      | apps/playground/src/blits/flowSignals.ts:123 (Builder.signal)                                      |     7 |     1 | medium   |
| D35 | Flow diagrams omit signal dependencies beneath ordinary expression nodes                                  | apps/playground/src/blits/flowSignals.ts:141 (Builder.inputs)                                      |     – |     0 | medium   |
| D36 | A level named by a template literal disappears from its fold                                              | apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)                                          |     8 |     1 | low      |
| D37 | A signal built with input cannot be reused from a stagger in Both                                         | apps/playground/src/blits/flowSignals.ts:64 (OPS)                                                  |     – |     0 | low      |
| D38 | Signal labels erase spread options                                                                        | apps/playground/src/blits/flowSignals.ts:93 (argText)                                              |     – |     0 | low      |
| D39 | Imported names and IDs can collide and silently drop a flow edge                                          | apps/playground/src/blits/flowSignals.ts:123 (Builder.edge)                                        |     – |     0 | low      |
| D40 | An explicit zero fade-in is hidden even when it changes rise behavior                                     | apps/playground/src/blits/params.ts:77 (clockParams)                                               |     – |     0 | low      |
| D41 | Custom span fits all display the same value.                                                              | apps/playground/src/blits/params.ts:106 (fitText)                                                  |     – |     0 | low      |
| D42 | An extracted signal can lose the receiver its callback captures                                           | apps/playground/src/blits/flowSignals.ts:173 (Builder.signal)                                      |     – |     0 | low      |
| D43 | The diagram drops the output function from function patch parameters                                      | apps/playground/src/blits/params.ts:41 (patchParams)                                               |     – |     0 | low      |
| D44 | Motion parameters flatten vector bounds into a single list                                                | apps/playground/src/blits/params.ts:53 (patchParams)                                               |     – |     0 | low      |
| D45 | Destructuring assignment keys are counted as free references, creating phantom level dependencies         | apps/playground/src/blits/ast.ts:169 (freeReferences)                                              |     4 |     1 | low      |
| D46 | Flattening a callback label removes line breaks that change JavaScript behavior                           | apps/playground/src/blits/ast.ts:44 (flatCode)                                                     |     4 |     5 | low      |
| D47 | A generated weight with a long sum can stop the Flow diagram from rendering                               | apps/playground/src/blits/ast.ts:175 (freeReferences)                                              |     4 |     1 | low      |
| D48 | Wiring copies a signal expression that needs its enclosing generator, producing invalid source            | apps/playground/src/blits/flowSignals.ts:209 (Builder.signal)                                      |     4 |     2 | low      |
| D49 | Arrow parameters can push the whole expression body out of the Flow label                                 | apps/playground/src/blits/flowSignals.ts:83 (bodyOf)                                               |     4 |     4 | low      |
| D50 | The Flow diagram shows a patch ease that playback drops                                                   | apps/playground/src/blits/params.ts:37 (patchParams)                                               |     4 |     1 | medium   |
| D51 | Calling around through an alias hides the pointer input in the flow                                       | apps/playground/src/blits/flowSignals.ts:235 (Builder.inputs)                                      |     5 |     1 | medium   |
| D52 | Pointer-only weights read the current pointer position instead of the recorded one when scrubbing back    | apps/playground/src/blits/expr.ts:116 (compileIn)                                                  |     5 |     1 | medium   |
| D53 | Rewiring an inline around call can freeze a live radius into a constant                                   | apps/playground/src/blits/flowSignals.ts:217 (Builder.signal)                                      |     5 |     1 | medium   |
| D54 | Flow shows span hints on members whose owner ignores them                                                 | apps/playground/src/blits/params.ts:145 (voiceParams)                                              |     5 |     1 | low      |
| D55 | Syntax diagnostics treat carriage-return line endings as one line, so every error is reported on line one | apps/playground/src/blits/expr.ts:83 (syntaxLineOf)                                                |     6 |     3 | low      |
| D56 | A patch callback that failed to compile can still offer a draggable signal for wiring                     | apps/playground/src/blits/flowSignals.ts:251 (Builder.feed)                                        |     6 |     1 | low      |
| D57 | Signal labels show computed option keys as if they were literal keys                                      | apps/playground/src/blits/flowSignals.ts:123 (argText)                                             |     6 |     2 | low      |
| D58 | A keyframe easing label can show a long floating-point rounding artifact for an ordinary phase            | apps/playground/src/blits/params.ts:39 (patchParams)                                               |     6 |     2 | low      |
| D59 | A nested span shows two priority settings in the flow even though one overwrites the other                | apps/playground/src/blits/params.ts:149 (groupParams)                                              |     7 |     1 | medium   |
| D60 | Level nodes label the configured start value as if it were the live value                                 | apps/playground/src/blits/params.ts:159 (levelParams)                                              |     7 |     1 | low      |
| D61 | Clipping a label can cut a surrogate pair in half, so an emoji shows as an invalid character              | apps/playground/src/blits/params.ts:20 (clip)                                                      |     8 |     1 | low      |
| D62 | Group parameters omit authored marks                                                                      | apps/playground/src/blits/params.ts:113 (groupParams)                                              |     – |     0 | low      |
| D63 | A span's fit summary hides an explicit overrun cap                                                        | apps/playground/src/blits/params.ts:96 (spanParams)                                                |     – |     0 | low      |
| D64 | A blend strip displays a member's discarded numeric weight.                                               | apps/playground/src/blits/params.ts:101 (voiceParams)                                              |     – |     0 | medium   |
| D65 | Flow and desk parameters omit a function patch's step callback.                                           | apps/playground/src/blits/params.ts:33 (patchParams)                                               |     – |     0 | low      |
| D66 | Blended voices display a weight the engine discards.                                                      | apps/playground/src/blits/flow.ts:81 (flowOf)                                                      |     – |     0 | low      |
| D67 | Valid expressions with trailing comments or redundant grouping are marked faulted                         | apps/playground/src/blits/flow.ts:51 (parse)                                                       |     – |     0 | medium   |
| D68 | A recognized signal call hides level dependencies inside its arguments                                    | apps/playground/src/blits/flow.ts:120 (Builder.signal)                                             |     – |     0 | medium   |
| D69 | The combined diagram loses flow parameters when a group gains children                                    | apps/playground/src/blits/both.ts:35 (bothOf)                                                      |     – |     0 | medium   |
| D70 | An inherited property can cause a plain role to be classified as a blend.                                 | apps/playground/src/blits/flow.ts:228 (flowOf)                                                     |     – |     0 | medium   |
| D71 | Flow dependency extraction misses signals inside expression bodies.                                       | apps/playground/src/blits/flow.ts:146 (Builder.inputs)                                             |     – |     0 | medium   |
| D72 | Rewiring a nested operator can copy references to out-of-scope variables.                                 | apps/playground/src/blits/flow.ts:129 (Builder.signal)                                             |     – |     0 | medium   |
| D73 | A blend expression can overwrite another voice's signal flow.                                             | apps/playground/src/blits/flow.ts:242 (flowOf)                                                     |     – |     0 | low      |
| D74 | Both sends a boxed group's weight to a port the box does not have                                         | apps/playground/src/blits/both.ts:54 (bothOf)                                                      |     – |     0 | medium   |
| D75 | Boxing a group can erase its fault indicator.                                                             | apps/playground/src/blits/both.ts:25 (bothOf)                                                      |     – |     0 | low      |
| D76 | Patch expressions do not contribute their signal dependencies to the flow.                                | apps/playground/src/blits/flow.ts:86 (flowOf)                                                      |     – |     0 | medium   |
| D77 | Blend steps show the selector as each member's weight                                                     | apps/playground/src/blits/flow.ts:88 (flowOf)                                                      |     – |     0 | medium   |
| D78 | Both leaves a grouped voice's processing steps outside its group                                          | apps/playground/src/blits/both.ts:25 (bothOf)                                                      |     – |     0 | low      |
| D79 | Flow stamps show unbounded folds for channels with authored bounds.                                       | apps/playground/src/blits/flow.ts:132 (flowOf)                                                     |     – |     0 | medium   |
| D80 | The signal diagram puts staggering before the target that guards it.                                      | apps/playground/src/blits/flow.ts:103 (flowOf)                                                     |     – |     0 | low      |
| D81 | Signals used in motion options are absent from their channel folds in the flow                            | apps/playground/src/blits/flow.ts:96 (flowOf)                                                      |     9 |     5 | medium   |
| D82 | Wiring an outer signal can freeze a nested pointer radius into a constant                                 | apps/playground/src/blits/flowSignals.ts:235 (Builder.signal)                                      |     9 |     3 | medium   |
| D83 | A channel fold can show the default rest for a composition that has a different rule                      | apps/playground/src/blits/flow.ts:157 (foldOf)                                                     |     9 |     2 | medium   |
| D84 | A blend selector that was never checked can be wired as a weight                                          | apps/playground/src/blits/flow.ts:113 (flowOf)                                                     |     9 |     1 | low      |
| D85 | The color fold can display a rest with the wrong number of layers                                         | apps/playground/src/blits/flow.ts:172 (foldOf)                                                     |    10 |     3 | low      |
| D86 | A nested span displays two different priorities under the same label                                      | apps/playground/src/blits/params.ts:158 (groupParams)                                              |    10 |     2 | low      |
| D87 | A valid whole weight can lose its source port when drawn as a signal                                      | apps/playground/src/blits/flowSignals.ts:308 (Builder.field)                                       |    11 |     1 | medium   |
| D88 | A span diagram shows an old stagger share after switching to queue order                                  | apps/playground/src/blits/params.ts:134 (spanParams)                                               |    11 |     1 | low      |
| D89 | Removing a patch's step leaves stepping settings visible in the diagrams                                  | apps/playground/src/blits/params.ts:145 (voiceParams)                                              |    11 |     1 | low      |
| D90 | The flow shows a voice's start time even though its parent span ignores it                                | apps/playground/src/blits/params.ts:83 (clockParams)                                               |    12 |     1 | low      |
| D91 | The README gives the displayed target and stagger steps in the reverse of the order the flow shows        | apps/playground/src/blits/flowSignals.ts:75 (STEPS)                                                |    12 |     1 | low      |
| D92 | A reusable signal loses its wiring port when it uses the browser console                                  | apps/playground/src/blits/flowSignals.ts:241 (Builder.signal)                                      |    13 |     1 | low      |
| D93 | Clipping a label can change the last visible character                                                    | apps/playground/src/blits/params.ts:22 (clipLabel)                                                 |    13 |     1 | low      |
