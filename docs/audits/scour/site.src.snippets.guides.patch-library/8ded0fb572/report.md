# site.src.snippets.guides.patch-library: saturation

Repeated blind reviews of the area `site.src.snippets.guides.patch-library` (3 files, 74 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (5.4%). The next defect should cost about $0.67. `skulkr scour report site.src.snippets.guides.patch-library` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.09 |    $0.05 |     0.7 |
|   2 | codex  |        4 |   2 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.11 |    $0.05 |     0.7 |
|   3 | codex  |        4 |   0 |        4 |   0 |   2 |        4.0 |    0.0 |     0.0% | $0.12 |    $0.08 |     0.9 |
|   4 | codex  |        5 |   5 |        9 |   5 |   2 |       13.7 |    4.7 |    26.3% | $0.24 |    $0.06 |     1.3 |
|   5 | codex  |        4 |   0 |        9 |   1 |   6 |        9.1 |    0.1 |     1.3% | $0.27 |    $0.09 |     1.1 |
|   6 | codex  |        4 |   1 |       10 |   2 |   3 |       10.6 |    0.6 |     5.4% | $0.26 |    $0.11 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        6 |        6.3 |    0.3 |    10.3% |       – |
| all sources | Chao2     |         6 |       10 |        6.0 |    0.6 |     5.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                                                                 | where                                                                   | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|------:|------:|----------|
| D1  | The host example never advances the pulse on the mix clock                                                                                                                                             | site/src/snippets/guides/patch-library/app.ts:15 (module setup)         |     1 |     3 | medium   |
| D2  | The host example omits history for debugger scrubbing                                                                                                                                                  | site/src/snippets/guides/patch-library/app.ts:14 (module setup)         |     1 |     3 | low      |
| D3  | The rendered app listing omits its imports                                                                                                                                                             | site/src/snippets/guides/patch-library/app.ts:5 (module scope)          |     2 |     2 | medium   |
| D4  | Remounting the host example accumulates global pointer listeners                                                                                                                                       | site/src/snippets/guides/patch-library/app.ts:18 (pointermove callback) |     2 |     2 | medium   |
| D5  | Unmounting from inside the draw callback does not stop the animation, which keeps running after unmount                                                                                                | site/src/snippets/guides/patch-library/app.ts:32 (mountLamps)           |     4 |     3 | medium   |
| D6  | The lamp animation keeps advancing while the page is out of focus instead of settling to rest                                                                                                          | site/src/snippets/guides/patch-library/app.ts:30 (mountLamps)           |     4 |     3 | medium   |
| D7  | Lamps respond to a pointer position before any pointer event has arrived, using a made-up initial position                                                                                             | site/src/snippets/guides/patch-library/app.ts:13 (mountLamps)           |     4 |     1 | low      |
| D8  | Lamps added after mount are drawn but never respond to pointer proximity                                                                                                                               | site/src/snippets/guides/patch-library/app.ts:21 (mountLamps)           |     4 |     2 | medium   |
| D9  | The recorded history leaves out the pointer positions that produced earlier poses, so seeking back cannot rebuild them                                                                                 | site/src/snippets/guides/patch-library/app.ts:17 (mountLamps)           |     4 |     3 | medium   |
| D10 | Pointer proximity compares viewport-relative pointer coordinates against lamp positions without converting between coordinate spaces, so proximity is wrong when lamps are not in viewport coordinates | site/src/snippets/guides/patch-library/app.ts:24 (mountLamps)           |     6 |     1 | medium   |
