# apps.playground.blits.flow: saturation

Repeated blind reviews of the area `apps.playground.blits.flow` (9 files, 985 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.16. `skulkr scour report apps.playground.blits.flow` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.39 |    $0.04 |     2.6 |
|   2 | codex  |       13 |   6 |       17 |  10 |   7 |       20.6 |    3.6 |    17.4% | $0.36 |    $0.04 |     2.8 |
|   3 | codex  |       15 |   6 |       23 |  14 |   2 |       55.7 |   32.7 |    31.4% | $0.35 |    $0.05 |     2.8 |
|   4 | codex  |       14 |   2 |       25 |  12 |   4 |       38.5 |   13.5 |    18.5% | $0.31 |    $0.06 |     2.6 |
|   5 | codex  |       14 |   2 |       27 |  12 |   3 |       46.2 |   19.2 |    15.9% | $0.48 |    $0.07 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       27 |       46.2 |   19.2 |    15.9% |       – |
| all sources | Chao2     |         5 |       27 |        5.0 |   19.2 |    15.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A stagger result that throws during numeric conversion crashes the score and flow panels | apps/playground/src/blits/clip.ts:21 (spreadOf)        |     1 |     5 | medium   |
| D2  | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass       | apps/playground/src/blits/clip.ts:131 (placeFrom)      |     1 |     3 | medium   |
| D3  | The score shows later subject starts for a reverse voice that starts them together       | apps/playground/src/blits/clip.ts:107 (clipOf)         |     1 |     2 | medium   |
| D4  | A targeted score clip includes stagger delays for subjects the voice never reaches       | apps/playground/src/blits/clip.ts:91 (clipOf)          |     1 |     1 | medium   |
| D5  | Valid expressions with trailing comments or redundant grouping are marked faulted        | apps/playground/src/blits/flow.ts:51 (parse)           |     1 |     5 | medium   |
| D6  | A recognized signal call hides level dependencies inside its arguments                   | apps/playground/src/blits/flow.ts:120 (Builder.signal) |     1 |     5 | medium   |
| D7  | The combined diagram loses flow parameters when a group gains children                   | apps/playground/src/blits/both.ts:35 (bothOf)          |     1 |     3 | medium   |
| D8  | Group parameters omit authored marks                                                     | apps/playground/src/blits/params.ts:113 (groupParams)  |     1 |     5 | low      |
| D9  | A span's fit summary hides an explicit overrun cap                                       | apps/playground/src/blits/params.ts:96 (spanParams)    |     1 |     4 | low      |
| D10 | The mixer desk can report no color for an active subtract layer                          | apps/playground/src/blits/desk.ts:84 (readoutOf)       |     1 |     5 | medium   |
| D11 | A custom span fit returning undefined throws outside the expression fault handler        | apps/playground/src/blits/expr.ts:123 (compileFit)     |     1 |     5 | medium   |
| D12 | Score stagger shading uses the wrong time when a voice starts partway.                   | apps/playground/src/blits/clip.ts:105 (clipOf)         |     2 |     1 | medium   |
| D13 | The mixer desk shows empty ordered color stacks as active.                               | apps/playground/src/blits/desk.ts:82 (readoutOf)       |     2 |     1 | low      |
| D14 | An inherited property can cause a plain role to be classified as a blend.                | apps/playground/src/blits/flow.ts:228 (flowOf)         |     2 |     1 | medium   |
| D15 | Formatting an error can throw out of the expression fault handler.                       | apps/playground/src/blits/expr.ts:43 (message)         |     2 |     1 | low      |
| D16 | The score draws a backward voice too early when it is sought beyond its end.             | apps/playground/src/blits/clip.ts:54 (playOf)          |     2 |     3 | medium   |
| D17 | A blend strip displays a member's discarded numeric weight.                              | apps/playground/src/blits/params.ts:101 (voiceParams)  |     2 |     3 | medium   |
| D18 | Flow dependency extraction misses signals inside expression bodies.                      | apps/playground/src/blits/flow.ts:146 (Builder.inputs) |     3 |     1 | medium   |
| D19 | Seeking before the first pass shortens the score clip.                                   | apps/playground/src/blits/clip.ts:59 (playOf)          |     3 |     3 | medium   |
| D20 | The score omits freeze inherited from an owner.                                          | apps/playground/src/blits/clip.ts:90 (clipOf)          |     3 |     1 | medium   |
| D21 | Score clips can extend past an explicitly placed end.                                    | apps/playground/src/blits/clip.ts:135 (placeFrom)      |     3 |     2 | medium   |
| D22 | The score cannot change a reverse infinite clip to a finite loop.                        | apps/playground/src/blits/clip.ts:54 (playOf)          |     3 |     1 | medium   |
| D23 | Pointer-driven staggers lose their delays in score and flow previews.                    | apps/playground/src/blits/clip.ts:17 (spreadOf)        |     3 |     2 | medium   |
| D24 | Rewiring a nested operator can copy references to out-of-scope variables.                | apps/playground/src/blits/flow.ts:129 (Builder.signal) |     4 |     1 | medium   |
| D25 | A blend expression can overwrite another voice's signal flow.                            | apps/playground/src/blits/flow.ts:242 (flowOf)         |     4 |     1 | low      |
| D26 | Reverse endless loops lose all score pass dividers.                                      | apps/playground/src/blits/clip.ts:54 (playOf)          |     5 |     1 | low      |
| D27 | Flow and desk parameters omit a function patch's step callback.                          | apps/playground/src/blits/params.ts:33 (patchParams)   |     5 |     1 | low      |
