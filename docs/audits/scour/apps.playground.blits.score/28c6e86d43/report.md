# apps.playground.blits.score: saturation

Repeated blind reviews of the area `apps.playground.blits.score` (5 files, 728 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.10. `skulkr scour report apps.playground.blits.score` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.45 |    $0.05 |     3.5 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.35 |    $0.06 |     2.5 |
|   3 | codex  |        9 |   3 |       17 |  10 |   2 |       33.7 |   16.7 |    28.7% | $0.39 |    $0.07 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       22 |       49.2 |   27.2 |    36.8% |       – |
| all sources | Chao2     |         6 |       22 |        3.0 |   27.2 |    36.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                                                             | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A reverse owner's clip omits the gap when a child seeks to a negative position.                    | apps/playground/src/blits/clip.ts:169 (entryOf)                                                   |     – |     0 | medium   |
| D2  | A paused voice sought outside its pass is drawn as playing indefinitely.                           | apps/playground/src/blits/clip.ts:74 (playOf)                                                     |     – |     0 | medium   |
| D3  | A fitted child's score can retain a seek that its span removed.                                    | apps/playground/src/blits/clip.ts:137 (clipOf)                                                    |     – |     0 | medium   |
| D4  | The loop handle offers incorrect pass stops under a reverse owner.                                 | apps/playground/src/blits/clip.ts:146 (clipOf)                                                    |     – |     0 | medium   |
| D5  | A reverse seek past the end hides an existing stagger spread.                                      | apps/playground/src/blits/clip.ts:30 (spreadOf)                                                   |     – |     0 | medium   |
| D6  | A stagger result that throws during numeric conversion crashes the score and flow panels           | apps/playground/src/blits/clip.ts:21 (spreadOf)                                                   |     – |     0 | medium   |
| D7  | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass                 | apps/playground/src/blits/clip.ts:131 (placeFrom)                                                 |     – |     0 | medium   |
| D8  | The score shows later subject starts for a reverse voice that starts them together                 | apps/playground/src/blits/clip.ts:107 (clipOf)                                                    |     – |     0 | medium   |
| D9  | A targeted score clip includes stagger delays for subjects the voice never reaches                 | apps/playground/src/blits/clip.ts:91 (clipOf)                                                     |     – |     0 | medium   |
| D10 | Score stagger shading uses the wrong time when a voice starts partway.                             | apps/playground/src/blits/clip.ts:105 (clipOf)                                                    |     – |     0 | medium   |
| D11 | The score draws a backward voice too early when it is sought beyond its end.                       | apps/playground/src/blits/clip.ts:54 (playOf)                                                     |     – |     0 | medium   |
| D12 | Seeking before the first pass shortens the score clip.                                             | apps/playground/src/blits/clip.ts:59 (playOf)                                                     |     – |     0 | medium   |
| D13 | The score omits freeze inherited from an owner.                                                    | apps/playground/src/blits/clip.ts:90 (clipOf)                                                     |     – |     0 | medium   |
| D14 | Score clips can extend past an explicitly placed end.                                              | apps/playground/src/blits/clip.ts:135 (placeFrom)                                                 |     – |     0 | medium   |
| D15 | The score cannot change a reverse infinite clip to a finite loop.                                  | apps/playground/src/blits/clip.ts:54 (playOf)                                                     |     – |     0 | medium   |
| D16 | Pointer-driven staggers lose their delays in score and flow previews.                              | apps/playground/src/blits/clip.ts:17 (spreadOf)                                                   |     – |     0 | medium   |
| D17 | Reverse endless loops lose all score pass dividers.                                                | apps/playground/src/blits/clip.ts:54 (playOf)                                                     |     – |     0 | low      |
| D18 | Score clips draw fades under reduced motion                                                        | apps/playground/src/blits/clip.ts:101 (clipOf)                                                    |     – |     0 | medium   |
| D19 | An endless child is drawn past the point where its reversing owner leaves it                       | apps/playground/src/blits/clip.ts:129 (enteredAt)                                                 |     – |     0 | medium   |
| D20 | A child loses its authored seek phase when its owner plays it backward.                            | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                 |     – |     0 | medium   |
| D21 | A finite clip draws its fade-out before the engine starts it.                                      | apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom) |     – |     0 | medium   |
| D22 | A backward voice inside a backward owner can collapse to a zero-length score clip.                 | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                 |     – |     0 | medium   |
| D23 | Score links can point at voices that failed compilation.                                           | apps/playground/src/blits/score.ts:162 (joinedLinks)                                              |     1 |     1 | medium   |
| D24 | A backward voice shows the wrong freeze hatch at its exit.                                         | apps/playground/src/blits/clip.ts:158 (clipOf)                                                    |     1 |     3 | medium   |
| D25 | An anchored instant is drawn as though the span had shed the voice.                                | apps/playground/src/blits/clip.ts:242 (placeFrom)                                                 |     1 |     3 | medium   |
| D26 | A fitted subgroup's score header uses a seek that its parent fit reset.                            | apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)                                           |     1 |     3 | medium   |
| D27 | A group's hit notches can extend past the end of its enclosing group.                              | apps/playground/src/blits/scoreHeaders.ts:45 (headerOf)                                           |     1 |     1 | medium   |
| D28 | A nested reverse clock collapses its child's visible passes.                                       | apps/playground/src/blits/score.ts:122 (clipsOf)                                                  |     1 |     1 | medium   |
| D29 | The score draws a voice at its saved start while its anchor is unresolved.                         | apps/playground/src/blits/score.ts:114 (clipsOf)                                                  |     1 |     2 | medium   |
| D30 | Dragging a clipped reverse child can leave its clip at the original position.                      | apps/playground/src/blits/score.ts:278 (startOf)                                                  |     1 |     3 | medium   |
| D31 | Selecting No hatch leaves an inherited hatch visible.                                              | apps/playground/src/blits/score.ts:245 (edited)                                                   |     1 |     3 | low      |
| D32 | A staggered child under a reverse owner can begin playing before its score clip starts.            | apps/playground/src/blits/clip.ts:183 (entryOf)                                                   |     1 |     1 | medium   |
| D33 | A reverse child whose interval falls before its owner opens is placed outside the owner.           | apps/playground/src/blits/clip.ts:191 (entryOf)                                                   |     2 |     1 | medium   |
| D34 | A plain-name anchor link points to the first duplicate when blits resolves the anchor to the last. | apps/playground/src/blits/score.ts:135 (clipsOf)                                                  |     2 |     1 | medium   |
| D35 | Anchor links for a voice's in and out marks attach to its start and end.                           | apps/playground/src/blits/score.ts:138 (clipsOf)                                                  |     2 |     1 | medium   |
| D36 | A start anchor to a reverse child points to its visual entry instead of its start mark.            | apps/playground/src/blits/clip.ts:238 (placeFrom)                                                 |     2 |     2 | medium   |
| D37 | A positive seek hides voice hits that the player takes late.                                       | apps/playground/src/blits/clip.ts:166 (clipOf)                                                    |     3 |     1 | medium   |
| D38 | An unresolved voice anchor leaves its hits visible at fallback times.                              | apps/playground/src/blits/score.ts:117 (clipsOf)                                                  |     3 |     1 | medium   |
| D39 | A simultaneous group end replaces a clip's earlier fade with a hard cut.                           | apps/playground/src/blits/score.ts:124 (clipsOf)                                                  |     3 |     1 | medium   |
