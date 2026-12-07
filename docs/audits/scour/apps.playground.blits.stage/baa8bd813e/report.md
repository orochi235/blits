# apps.playground.blits.stage: saturation

Repeated blind reviews of the area `apps.playground.blits.stage` (10 files, 907 lines) at the frozen commit
`baa8bd813e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (17.7%). The next defect should cost about $0.20. `skulkr scour report apps.playground.blits.stage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       16 |  17 |       17 |  17 |   0 |          – |      – |        – | $0.68 |    $0.04 |     4.5 |
|   2 | codex  |       11 |   3 |       20 |  12 |   8 |       24.5 |    4.5 |    18.4% | $0.47 |    $0.06 |     3.2 |
|   3 | codex  |       14 |   5 |       25 |  13 |   7 |       33.0 |    8.0 |    20.1% | $0.49 |    $0.07 |     3.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       27 |       41.8 |   14.8 |    17.7% |       – |
| all sources | Chao2     |         8 |       27 |        3.0 |   14.8 |    17.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A line break before an around argument list disables pointer weights                     | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     1 |     2 | medium   |
| D2  | A weight that constructs around on each read leaks circles                               | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                         |     1 |     3 | medium   |
| D3  | Enabling solos duplicates named-score announcements in the full mix                      | apps/playground/src/blits/compile.ts:87 (compile)                                                  |     1 |     2 | medium   |
| D4  | A solo can satisfy a named-score query with a copy of the querying voice                 | apps/playground/src/blits/compile.ts:91 (compile)                                                  |     – |     0 | medium   |
| D5  | The letters stage renders combining accents in separate cells                            | apps/playground/src/blits/stage.ts:16 (subjectsOf)                                                 |     2 |     1 | medium   |
| D6  | Aliasing around disables its subject positions.                                          | apps/playground/src/blits/pointer.ts:45 (usesAround)                                               |     1 |     2 | medium   |
| D7  | An empty event tag applies different filters to booking and draining.                    | apps/playground/src/blits/events.ts:43 (EventLog.attach)                                           |     1 |     1 | low      |
| D8  | Read-only score builds still announce themselves to the debug panel.                     | apps/playground/src/blits/compile.ts:81 (compile)                                                  |     – |     0 | low      |
| D9  | A stagger result that throws during numeric conversion crashes the score and flow panels | apps/playground/src/blits/clip.ts:21 (spreadOf)                                                    |     1 |     3 | medium   |
| D10 | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass       | apps/playground/src/blits/clip.ts:131 (placeFrom)                                                  |     1 |     1 | medium   |
| D11 | The score shows later subject starts for a reverse voice that starts them together       | apps/playground/src/blits/clip.ts:107 (clipOf)                                                     |     – |     0 | medium   |
| D12 | A targeted score clip includes stagger delays for subjects the voice never reaches       | apps/playground/src/blits/clip.ts:91 (clipOf)                                                      |     – |     0 | medium   |
| D13 | A custom span fit returning undefined throws outside the expression fault handler        | apps/playground/src/blits/expr.ts:123 (compileFit)                                                 |     – |     0 | medium   |
| D14 | Score stagger shading uses the wrong time when a voice starts partway.                   | apps/playground/src/blits/clip.ts:105 (clipOf)                                                     |     – |     0 | medium   |
| D15 | Formatting an error can throw out of the expression fault handler.                       | apps/playground/src/blits/expr.ts:43 (message)                                                     |     2 |     1 | medium   |
| D16 | The score draws a backward voice too early when it is sought beyond its end.             | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     1 |     1 | medium   |
| D17 | Seeking before the first pass shortens the score clip.                                   | apps/playground/src/blits/clip.ts:59 (playOf)                                                      |     1 |     2 | medium   |
| D18 | The score omits freeze inherited from an owner.                                          | apps/playground/src/blits/clip.ts:90 (clipOf)                                                      |     1 |     3 | medium   |
| D19 | Score clips can extend past an explicitly placed end.                                    | apps/playground/src/blits/clip.ts:135 (placeFrom)                                                  |     – |     0 | medium   |
| D20 | The score cannot change a reverse infinite clip to a finite loop.                        | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     – |     0 | medium   |
| D21 | Pointer-driven staggers lose their delays in score and flow previews.                    | apps/playground/src/blits/clip.ts:17 (spreadOf)                                                    |     1 |     3 | medium   |
| D22 | Reverse endless loops lose all score pass dividers.                                      | apps/playground/src/blits/clip.ts:54 (playOf)                                                      |     – |     0 | low      |
| D23 | Disposing the player leaves its booker hooked                                            | apps/playground/src/blits/events.ts:32 (EventLog)                                                  |     1 |     2 | low      |
| D24 | A SyntaxError during expression evaluation loses its author line                         | apps/playground/src/blits/expr.ts:76 (compileIn)                                                   |     1 |     2 | low      |
| D25 | Score clips draw fades under reduced motion                                              | apps/playground/src/blits/clip.ts:101 (clipOf)                                                     |     1 |     2 | medium   |
| D26 | Unnamed builds create unnamed mixes for the score and diagrams                           | apps/playground/src/blits/compile.ts:83 (compile)                                                  |     1 |     3 | low      |
| D27 | An endless child is drawn past the point where its reversing owner leaves it             | apps/playground/src/blits/clip.ts:129 (enteredAt)                                                  |     1 |     1 | medium   |
| D28 | A NaN voice weight masks valid weights on the same channel                               | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                              |     1 |     1 | low      |
| D29 | A child loses its authored seek phase when its owner plays it backward.                  | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                  |     2 |     1 | medium   |
| D30 | Blended voices display a weight the engine discards.                                     | apps/playground/src/blits/flow.ts:81 (flowOf)                                                      |     3 |     1 | low      |
| D31 | A finite clip draws its fade-out before the engine starts it.                            | apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom)  |     3 |     1 | medium   |
| D32 | A backward voice inside a backward owner can collapse to a zero-length score clip.       | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                  |     3 |     1 | medium   |
| D33 | Inline level reads lose input tracking.                                                  | apps/playground/src/blits/expr.ts:94 (compileIn)                                                   |     3 |     1 | medium   |
| D34 | A rejected async expression escapes the playground's fault handling.                     | apps/playground/src/blits/expr.ts:79 (compileIn), apps/playground/src/blits/expr.ts:86 (compileIn) |     3 |     1 | low      |
