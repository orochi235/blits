# apps.playground.blits.expr: saturation

Repeated blind reviews of the area `apps.playground.blits.expr` (7 files, 835 lines) at the frozen commit
`889a98c2a1`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.6%). The next defect should cost about $0.17. `skulkr scour report apps.playground.blits.expr` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.37 |    $0.03 |     2.5 |
|   2 | codex  |       13 |   6 |       19 |  12 |   7 |       24.1 |    5.1 |    21.3% | $0.39 |    $0.04 |     3.1 |
|   3 | codex  |       14 |   3 |       22 |  10 |   6 |       27.6 |    5.6 |    15.6% | $0.32 |    $0.05 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       25 |       30.2 |    5.2 |    14.6% |       – |
| all sources | Chao2     |         6 |       25 |        3.0 |    5.2 |    14.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Nested bindings hide external dependencies when the flow extracts a signal               | apps/playground/src/blits/ast.ts:64 (freeOf)                                                       |     1 |     3 | medium   |
| D2  | A callback-local level function is drawn as a composition level                          | apps/playground/src/blits/flowSignals.ts:103 (Builder.signal)                                      |     1 |     3 | medium   |
| D3  | Parenthesizing a signal's callee hides the operator in the flow                          | apps/playground/src/blits/flowSignals.ts:20 (calleeOf)                                             |     2 |     2 | low      |
| D4  | Strict-mode syntax errors can still produce wireable weight nodes                        | apps/playground/src/blits/flowSignals.ts:47 (parse)                                                |     1 |     1 | low      |
| D5  | A nested share signal cannot be wired from the flow                                      | apps/playground/src/blits/flowSignals.ts:8 (OPS)                                                   |     2 |     1 | low      |
| D6  | Parenthesizing a literal level argument hides its dependency in the flow diagram.        | apps/playground/src/blits/flowSignals.ts:29 (levelNameOf)                                          |     – |     0 | low      |
| D7  | Signal calls that use standard JavaScript globals cannot be wired to another weight.     | apps/playground/src/blits/flowSignals.ts:123 (Builder.signal)                                      |     – |     0 | low      |
| D8  | Flow diagrams omit signal dependencies beneath ordinary expression nodes                 | apps/playground/src/blits/flowSignals.ts:141 (Builder.inputs)                                      |     – |     0 | medium   |
| D9  | Compiled expressions fail to track inputs read through level aliases.                    | apps/playground/src/blits/expr.ts:155 (levelsReadBy)                                               |     1 |     3 | medium   |
| D10 | A throwing plan getter bypasses the fit fallback.                                        | apps/playground/src/blits/expr.ts:182 (compileFit)                                                 |     1 |     2 | low      |
| D11 | Malformed fit plans pass validation and produce invalid span timings.                    | apps/playground/src/blits/expr.ts:162 (isPlan)                                                     |     1 |     3 | medium   |
| D12 | An around-based stagger preview treats every plotted position as missing.                | apps/playground/src/blits/stamps.ts:61 (delaysOf)                                                  |     1 |     3 | medium   |
| D13 | A dynamic radius causes the pointer's circle collection to grow without bound.           | apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)                                         |     1 |     1 | medium   |
| D14 | An invalid easing leaves an unused circle behind on every retry.                         | apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)                                         |     1 |     3 | medium   |
| D15 | Escaped around identifiers compile without plotting subjects.                            | apps/playground/src/blits/pointer.ts:61 (namesAround)                                              |     1 |     2 | low      |
| D16 | A reverse owner's clip omits the gap when a child seeks to a negative position.          | apps/playground/src/blits/clip.ts:169 (entryOf)                                                    |     1 |     2 | medium   |
| D17 | A paused voice sought outside its pass is drawn as playing indefinitely.                 | apps/playground/src/blits/clip.ts:74 (playOf)                                                      |     1 |     1 | medium   |
| D18 | An exception while describing an error can abort expression evaluation.                  | apps/playground/src/blits/expr.ts:46 (message)                                                     |     1 |     2 | low      |
| D19 | An easing literal in a weight allocates a permanent pointer circle on every read.        | apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)                                         |     2 |     2 | medium   |
| D20 | A custom pointer easing can throw outside expression fault handling.                     | apps/playground/src/blits/expr.ts:99 (compileIn)                                                   |     2 |     1 | medium   |
| D21 | A fitted child's score can retain a seek that its span removed.                          | apps/playground/src/blits/clip.ts:137 (clipOf)                                                     |     2 |     1 | medium   |
| D22 | Reapplying delay stamps duplicates the spread parameter.                                 | apps/playground/src/blits/stamps.ts:92 (stampDelays)                                               |     2 |     1 | low      |
| D23 | Accessing a function's constructor property can throw outside expression fault handling. | apps/playground/src/blits/expr.ts:96 (compileIn)                                                   |     3 |     1 | low      |
| D24 | The loop handle offers incorrect pass stops under a reverse owner.                       | apps/playground/src/blits/clip.ts:146 (clipOf)                                                     |     3 |     1 | medium   |
| D25 | A reverse seek past the end hides an existing stagger spread.                            | apps/playground/src/blits/clip.ts:30 (spreadOf)                                                    |     3 |     1 | medium   |
| D26 | A line break before an around argument list disables pointer weights                     | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     – |     0 | medium   |
| D27 | A weight that constructs around on each read leaks circles                               | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                         |     – |     0 | medium   |
| D28 | Aliasing around disables its subject positions.                                          | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     – |     0 | medium   |
| D29 | A stagger result that throws during numeric conversion crashes the score and flow panels | apps/playground/src/blits/clip.ts:21 (spreadOf)                                                    |     – |     0 | medium   |
| D30 | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass       | apps/playground/src/blits/clip.ts:131 (placeFrom)                                                  |     – |     0 | medium   |
| D31 | The score shows later subject starts for a reverse voice that starts them together       | apps/playground/src/blits/clip.ts:107 (clipOf)                                                     |     – |     0 | medium   |
| D32 | A targeted score clip includes stagger delays for subjects the voice never reaches       | apps/playground/src/blits/clip.ts:91 (clipOf)                                                      |     – |     0 | medium   |
| D33 | A custom span fit returning undefined throws outside the expression fault handler        | apps/playground/src/blits/expr.ts:123 (compileFit)                                                 |     – |     0 | medium   |
| D34 | Score stagger shading uses the wrong time when a voice starts partway.                   | apps/playground/src/blits/clip.ts:105 (clipOf)                                                     |     – |     0 | medium   |
| D35 | Formatting an error can throw out of the expression fault handler.                       | apps/playground/src/blits/expr.ts:43 (message)                                                     |     – |     0 | medium   |
| D36 | The score draws a backward voice too early when it is sought beyond its end.             | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     – |     0 | medium   |
| D37 | Seeking before the first pass shortens the score clip.                                   | apps/playground/src/blits/clip.ts:59 (playOf)                                                      |     – |     0 | medium   |
| D38 | The score omits freeze inherited from an owner.                                          | apps/playground/src/blits/clip.ts:90 (clipOf)                                                      |     – |     0 | medium   |
| D39 | Score clips can extend past an explicitly placed end.                                    | apps/playground/src/blits/clip.ts:135 (placeFrom)                                                  |     – |     0 | medium   |
| D40 | The score cannot change a reverse infinite clip to a finite loop.                        | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     – |     0 | medium   |
| D41 | Pointer-driven staggers lose their delays in score and flow previews.                    | apps/playground/src/blits/clip.ts:17 (spreadOf)                                                    |     – |     0 | medium   |
| D42 | Reverse endless loops lose all score pass dividers.                                      | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     – |     0 | low      |
| D43 | A SyntaxError during expression evaluation loses its author line                         | apps/playground/src/blits/expr.ts:76 (compileIn)                                                   |     – |     0 | low      |
| D44 | Score clips draw fades under reduced motion                                              | apps/playground/src/blits/clip.ts:101 (clipOf)                                                     |     – |     0 | medium   |
| D45 | An endless child is drawn past the point where its reversing owner leaves it             | apps/playground/src/blits/clip.ts:129 (enteredAt)                                                  |     – |     0 | medium   |
| D46 | A NaN voice weight masks valid weights on the same channel                               | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                              |     – |     0 | low      |
| D47 | A child loses its authored seek phase when its owner plays it backward.                  | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                  |     – |     0 | medium   |
| D48 | A finite clip draws its fade-out before the engine starts it.                            | apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom)  |     – |     0 | medium   |
| D49 | A backward voice inside a backward owner can collapse to a zero-length score clip.       | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                  |     – |     0 | medium   |
| D50 | Inline level reads lose input tracking.                                                  | apps/playground/src/blits/expr.ts:94 (compileIn)                                                   |     – |     0 | medium   |
| D51 | A rejected async expression escapes the playground's fault handling.                     | apps/playground/src/blits/expr.ts:79 (compileIn), apps/playground/src/blits/expr.ts:86 (compileIn) |     – |     0 | low      |
