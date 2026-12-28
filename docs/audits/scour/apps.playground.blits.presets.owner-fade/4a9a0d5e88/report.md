# apps.playground.blits.presets.owner-fade: saturation

Repeated blind reviews of the area `apps.playground.blits.presets.owner-fade` (5 files, 219 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.95). The next defect should cost about $0.24. `skulkr ledger report apps.playground.blits.presets.owner-fade` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.17 |    $0.08 |     0.9 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.23 |    $0.20 |     1.1 |
|   3 | codex  |        3 |   2 |        4 |   2 |   1 |        4.3 |    0.3 |    19.0% | $0.17 |    $0.14 |     1.3 |
|   4 | codex  |        1 |   0 |        4 |   2 |   1 |        4.4 |    0.4 |    18.8% | $0.21 |    $0.19 |     1.1 |
|   5 | codex  |        2 |   1 |        5 |   3 |   1 |        6.2 |    1.2 |    25.7% | $0.17 |    $0.19 |     1.2 |
|   6 | codex  |        1 |   1 |        6 |   4 |   1 |        8.5 |    2.5 |    33.1% | $0.24 |    $0.20 |     1.5 |
|   7 | codex  |        2 |   2 |        8 |   6 |   1 |       14.4 |    6.4 |    43.7% | $0.25 |    $0.18 |     1.4 |
|   8 | codex  |        1 |   0 |        8 |   5 |   2 |       13.5 |    5.5 |    32.1% | $0.19 |    $0.20 |     1.0 |
|   9 | codex  |        2 |   0 |        8 |   4 |   2 |       11.6 |    3.6 |    22.2% | $0.23 |    $0.23 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        3 |        3.0 |    0.0 |    10.0% |       – |
| all sources | Chao2     |         9 |        8 |        9.0 |    3.6 |    22.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                                                       | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|------:|------:|----------|
| D1  | Span fit makes the dots vanish at the start of the grow voice                              | apps/playground/src/blits/presets/span-fit.ts:15 (swing)                    |     1 |     5 | medium   |
| D2  | Pointer Glow stays dark when the pointer moves over the stage                              | apps/playground/src/blits/presets/pointer-glow.ts:18 (c)                    |     1 |     2 | low      |
| D3  | Owner fade toggles the warm tint at full strength.                                         | apps/playground/src/blits/presets/owner-fade.ts:52 (warm voice)             |     3 |     1 | medium   |
| D4  | Pointer Glow's tint changes abruptly while its halo transitions gradually.                 | apps/playground/src/blits/presets/pointer-glow.ts:22 (glow voice)           |     3 |     1 | medium   |
| D5  | The last letter's bob misses the entire shared fade-in                                     | apps/playground/src/blits/presets/owner-fade.ts:38 (owner fade composition) |     5 |     1 | low      |
| D6  | Stagger wave snaps to rest on every default playback lap                                   | apps/playground/src/blits/presets/stagger-wave.ts:7 (composition)           |     6 |     2 | medium   |
| D7  | Pointer Glow responds to the stage pointer even when the documented mouse input is at zero | apps/playground/src/blits/presets/pointer-glow.ts:20 (glow weight)          |     7 |     3 | low      |
| D8  | Spring Retarget starts the top row outside the stage                                       | apps/playground/src/blits/presets/spring-retarget.ts:22 (spring patch)      |     7 |     1 | low      |
