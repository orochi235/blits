# apps.playground.blits.flowSignals: saturation

Repeated blind reviews of the area `apps.playground.blits.flowSignals` (4 files, 801 lines) at the frozen commit
`5fd0d7d5d0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report apps.playground.blits.flowSignals` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.24 |    $0.02 |     2.2 |
|   2 | codex  |        9 |   2 |       14 |   7 |   7 |       15.8 |    1.8 |    11.1% | $0.26 |    $0.04 |     2.3 |
|   3 | codex  |        9 |   2 |       16 |   8 |   2 |       26.7 |   10.7 |    21.3% | $0.26 |    $0.05 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       16 |       26.7 |   10.7 |    21.3% |       – |
| all sources | Chao2     |         3 |       16 |        3.0 |   10.7 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                      | where                                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A class's own receiver prevents a self-contained signal from being wired    | apps/playground/src/blits/ast.ts:118 (freeReferences)         |     1 |     3 | low      |
| D2  | Inline pointer weights lose ball-change invalidation                        | apps/playground/src/blits/expr.ts:124 (compileIn)             |     1 |     1 | medium   |
| D3  | A throwing input getter escapes the compiler's error handling               | apps/playground/src/blits/expr.ts:124 (compileIn)             |     1 |     3 | low      |
| D4  | A thrown Error can send a non-text value to the editor                      | apps/playground/src/blits/expr.ts:49 (message)                |     1 |     2 | low      |
| D5  | An authored fit cannot request the engine's unlimited overrun               | apps/playground/src/blits/expr.ts:217 (fitPlanOf)             |     1 |     3 | medium   |
| D6  | A custom fit can corrupt the claims even when the plan falls back           | apps/playground/src/blits/expr.ts:235 (compileFit)            |     1 |     3 | medium   |
| D7  | The flow drops level edges through simple helper aliases                    | apps/playground/src/blits/flowSignals.ts:158 (Builder.signal) |     1 |     3 | medium   |
| D8  | A plain argument expression can hide a statically named level               | apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)     |     1 |     2 | medium   |
| D9  | Reusable signals that use structuredClone lose their output port            | apps/playground/src/blits/flowSignals.ts:187 (Builder.signal) |     1 |     1 | low      |
| D10 | Whitespace in string literals changes when shown in flow labels             | apps/playground/src/blits/flowSignals.ts:70 (clip)            |     1 |     1 | low      |
| D11 | Fit previews fail to extract the body of a parenthesized callback           | apps/playground/src/blits/params.ts:114 (fitText)             |     1 |     1 | low      |
| D12 | An expression that failed to compile can still be wired into another weight | apps/playground/src/blits/flowSignals.ts:234 (Builder.field)  |     1 |     3 | medium   |
| D13 | Syntax errors after a valid new.target are reported on the wrong line.      | apps/playground/src/blits/expr.ts:72 (syntaxLineOf)           |     2 |     1 | low      |
| D14 | Voice parameters omit keyframe easing overrides.                            | apps/playground/src/blits/params.ts:36 (patchParams)          |     2 |     1 | low      |
| D15 | Reusing a signal that captures a private field produces invalid source      | apps/playground/src/blits/ast.ts:89 (freeReferences)          |     3 |     1 | low      |
| D16 | The flow shows a frame-gap step override as a zero-millisecond interval     | apps/playground/src/blits/params.ts:139 (voiceParams)         |     3 |     1 | low      |
