# apps.playground.blits.expr: saturation

Repeated blind reviews of the area `apps.playground.blits.expr` (6 files, 764 lines) at the frozen commit
`c8eb28136e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D50 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.22. `skulkr ledger report apps.playground.blits.expr` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.32 |    $0.05 |     1.9 |
|   2 | codex  |        4 |   1 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.32 |    $0.09 |     2.0 |
|   3 | codex  |        1 |   0 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.36 |    $0.14 |     2.6 |
|   4 | codex  |        5 |   1 |        8 |   4 |   1 |       10.3 |    2.3 |    21.4% | $0.34 |    $0.17 |     2.0 |
|   5 | codex  |        4 |   4 |       12 |   8 |   1 |       23.2 |   11.2 |    37.6% | $0.42 |    $0.15 |     2.5 |
|   6 | codex  |        4 |   0 |       12 |   4 |   5 |       13.3 |    1.3 |    11.1% | $0.30 |    $0.17 |     1.7 |
|   7 | codex  |        4 |   1 |       13 |   5 |   2 |       18.4 |    5.4 |    15.8% | $0.36 |    $0.19 |     2.3 |
|   8 | codex  |        4 |   2 |       15 |   7 |   1 |       24.2 |    9.2 |    21.0% | $0.38 |    $0.19 |     2.7 |
|   9 | codex  |        5 |   2 |       17 |   9 |   1 |       33.0 |   16.0 |    23.7% | $0.40 |    $0.19 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       17.0 |    8.0 |    21.2% |       – |
| all sources | Chao2     |        25 |       23 |        9.0 |   37.4 |    26.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An around-based stagger preview treats every plotted position as missing.                                              | apps/playground/src/blits/stamps.ts:61 (delaysOf)                                                  |     – |     0 | medium   |
| D2  | A dynamic radius causes the pointer's circle collection to grow without bound.                                         | apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)                                         |     – |     0 | medium   |
| D3  | An invalid easing leaves an unused circle behind on every retry.                                                       | apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)                                         |     – |     0 | medium   |
| D4  | Escaped around identifiers compile without plotting subjects.                                                          | apps/playground/src/blits/pointer.ts:61 (namesAround)                                              |     – |     0 | low      |
| D5  | An easing literal in a weight allocates a permanent pointer circle on every read.                                      | apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)                                         |     – |     0 | medium   |
| D6  | Reapplying delay stamps duplicates the spread parameter.                                                               | apps/playground/src/blits/stamps.ts:92 (stampDelays)                                               |     – |     0 | low      |
| D7  | A line break before an around argument list disables pointer weights                                                   | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     – |     0 | medium   |
| D8  | A weight that constructs around on each read leaks circles                                                             | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                         |     – |     0 | medium   |
| D9  | Aliasing around disables its subject positions.                                                                        | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     – |     0 | medium   |
| D10 | A NaN voice weight masks valid weights on the same channel                                                             | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                              |     – |     0 | low      |
| D11 | Restamping a broken stagger preserves the old delay preview.                                                           | apps/playground/src/blits/stamps.ts:93 (stampDelays)                                               |     – |     0 | low      |
| D12 | Building a flow preview broadcasts a spurious mix lifecycle to the debug panel                                         | apps/playground/src/blits/stamps.ts:63 (previewScopeOf)                                            |     – |     0 | low      |
| D13 | A target that excludes every subject empties the clip only when a stagger is present; without one the clip still draws | apps/playground/src/blits/stagger.ts:15 (delaysIn)                                                 |     – |     0 | medium   |
| D14 | Stagger grids use grid positions for subjects with authored placement.                                                 | apps/playground/src/blits/stamps.ts:65 (previewScopeOf)                                            |     – |     0 | medium   |
| D15 | A fixed pointer radius with an inline custom ease exhausts the circle limit.                                           | apps/playground/src/blits/pointer.ts:59 (aroundIn)                                                 |     – |     0 | medium   |
| D16 | A class's own receiver prevents a self-contained signal from being wired                                               | apps/playground/src/blits/ast.ts:118 (freeReferences)                                              |     – |     0 | low      |
| D17 | Inline pointer weights lose ball-change invalidation                                                                   | apps/playground/src/blits/expr.ts:124 (compileIn)                                                  |     – |     0 | medium   |
| D18 | A throwing input getter escapes the compiler's error handling                                                          | apps/playground/src/blits/expr.ts:124 (compileIn)                                                  |     – |     0 | low      |
| D19 | A thrown Error can send a non-text value to the editor                                                                 | apps/playground/src/blits/expr.ts:49 (message)                                                     |     – |     0 | low      |
| D20 | An authored fit cannot request the engine's unlimited overrun                                                          | apps/playground/src/blits/expr.ts:217 (fitPlanOf)                                                  |     – |     0 | medium   |
| D21 | A custom fit can corrupt the claims even when the plan falls back                                                      | apps/playground/src/blits/expr.ts:235 (compileFit)                                                 |     – |     0 | medium   |
| D22 | Syntax errors after a valid new.target are reported on the wrong line.                                                 | apps/playground/src/blits/expr.ts:72 (syntaxLineOf)                                                |     – |     0 | low      |
| D23 | Reusing a signal that captures a private field produces invalid source                                                 | apps/playground/src/blits/ast.ts:89 (freeReferences)                                               |     – |     0 | low      |
| D24 | Nested bindings hide external dependencies when the flow extracts a signal                                             | apps/playground/src/blits/ast.ts:64 (freeOf)                                                       |     – |     0 | medium   |
| D25 | Compiled expressions fail to track inputs read through level aliases.                                                  | apps/playground/src/blits/expr.ts:155 (levelsReadBy)                                               |     – |     0 | medium   |
| D26 | A throwing plan getter bypasses the fit fallback.                                                                      | apps/playground/src/blits/expr.ts:182 (compileFit)                                                 |     – |     0 | low      |
| D27 | Malformed fit plans pass validation and produce invalid span timings.                                                  | apps/playground/src/blits/expr.ts:162 (isPlan)                                                     |     – |     0 | medium   |
| D28 | An exception while describing an error can abort expression evaluation.                                                | apps/playground/src/blits/expr.ts:46 (message)                                                     |     – |     0 | low      |
| D29 | A custom pointer easing can throw outside expression fault handling.                                                   | apps/playground/src/blits/expr.ts:99 (compileIn)                                                   |     – |     0 | medium   |
| D30 | Accessing a function's constructor property can throw outside expression fault handling.                               | apps/playground/src/blits/expr.ts:96 (compileIn)                                                   |     – |     0 | low      |
| D31 | A custom span fit returning undefined throws outside the expression fault handler                                      | apps/playground/src/blits/expr.ts:123 (compileFit)                                                 |     – |     0 | medium   |
| D32 | Formatting an error can throw out of the expression fault handler.                                                     | apps/playground/src/blits/expr.ts:43 (message)                                                     |     – |     0 | medium   |
| D33 | A SyntaxError during expression evaluation loses its author line                                                       | apps/playground/src/blits/expr.ts:76 (compileIn)                                                   |     – |     0 | low      |
| D34 | Inline level reads lose input tracking.                                                                                | apps/playground/src/blits/expr.ts:94 (compileIn)                                                   |     – |     0 | medium   |
| D35 | A rejected async expression escapes the playground's fault handling.                                                   | apps/playground/src/blits/expr.ts:79 (compileIn), apps/playground/src/blits/expr.ts:86 (compileIn) |     – |     0 | low      |
| D36 | Destructuring assignment keys are counted as free references, creating phantom level dependencies                      | apps/playground/src/blits/ast.ts:169 (freeReferences)                                              |     – |     0 | low      |
| D37 | Flattening a callback label removes line breaks that change JavaScript behavior                                        | apps/playground/src/blits/ast.ts:44 (flatCode)                                                     |     – |     0 | low      |
| D38 | A generated weight with a long sum can stop the Flow diagram from rendering                                            | apps/playground/src/blits/ast.ts:175 (freeReferences)                                              |     – |     0 | low      |
| D39 | Pointer-only weights read the current pointer position instead of the recorded one when scrubbing back                 | apps/playground/src/blits/expr.ts:116 (compileIn)                                                  |     – |     0 | medium   |
| D40 | Syntax diagnostics treat carriage-return line endings as one line, so every error is reported on line one              | apps/playground/src/blits/expr.ts:83 (syntaxLineOf)                                                |     – |     0 | low      |
| D41 | Compiled fits discard the plan's skip placement                                                                        | apps/playground/src/blits/expr.ts:241 (fitPlanOf)                                                  |     1 |     4 | medium   |
| D42 | The fit draft shares the caller's jump array, so a custom fit can mutate the caller's claims                           | apps/playground/src/blits/expr.ts:253 (compileFit)                                                 |     1 |     1 | low      |
| D43 | Place accepts arrays with extra coordinates despite the grid fallback contract                                         | apps/playground/src/blits/place.ts:30 (writePlaces)                                                |     1 |     3 | low      |
| D44 | A direct pointer weight loses the engine's implicit spatial bound                                                      | apps/playground/src/blits/pointer.ts:77 (Pointer.aroundIn)                                         |     1 |     1 | medium   |
| D45 | Distinct radii can permanently exhaust a live mix's pointer cache                                                      | apps/playground/src/blits/pointer.ts:70 (Pointer.aroundIn)                                         |     1 |     2 | medium   |
| D46 | Stamp weights round some exact decimal midpoints down                                                                  | apps/playground/src/blits/stamps.ts:32 (stampWeights)                                              |     1 |     3 | low      |
| D47 | Cached pointer easings can bypass rejection of mixed easing forms                                                      | apps/playground/src/blits/pointer.ts:65 (Pointer.aroundIn)                                         |     2 |     1 | low      |
| D48 | Scrubbing can replay an old pointer weight after the pointer moves                                                     | apps/playground/src/blits/pointer.ts:77 (Pointer.aroundIn)                                         |     4 |     1 | medium   |
| D49 | A place expression can animate subjects outside the mix's voices                                                       | apps/playground/src/blits/place.ts:28 (writePlaces)                                                |     5 |     3 | medium   |
| D50 | Giving a direct pointer weight an easing function removes its spatial bound                                            | apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)                                        |     5 |     5 | medium   |
| D51 | The stagger stamp puts right-to-left letters in the wrong columns                                                      | apps/playground/src/blits/stamps.ts:91 (delaysOf)                                                  |     5 |     4 | medium   |
| D52 | An empty letter stage produces a stagger stamp with infinite height                                                    | apps/playground/src/blits/stamps.ts:89 (delaysOf)                                                  |     5 |     4 | medium   |
| D53 | A weight that combines a level and a pointer replays the old pointer position                                          | apps/playground/src/blits/expr.ts:210 (readsBy)                                                    |     7 |     1 | medium   |
| D54 | Delay stamps keep a stale grid after a voice is removed                                                                | apps/playground/src/blits/stamps.ts:109 (stampDelays)                                              |     8 |     1 | low      |
| D55 | A throwing coordinate accessor aborts placement of the whole stage                                                     | apps/playground/src/blits/place.ts:30 (writePlaces)                                                |     8 |     1 | medium   |
| D56 | The stagger stamp and player capture different initial levels                                                          | apps/playground/src/blits/stamps.ts:60 (previewScopeOf)                                            |     9 |     1 | medium   |
| D57 | Reusing a steps options object can poison the pointer curve cache                                                      | apps/playground/src/blits/pointer.ts:114 (Pointer.aroundIn)                                        |     9 |     1 | low      |
