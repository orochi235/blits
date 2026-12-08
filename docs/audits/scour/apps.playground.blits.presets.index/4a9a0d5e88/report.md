# apps.playground.blits.presets.index: saturation

Repeated blind reviews of the area `apps.playground.blits.presets.index` (10 files, 596 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D2 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr scour report apps.playground.blits.presets.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.27 |    $0.09 |     1.5 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.27 |    $0.13 |     1.6 |
|   3 | codex  |        5 |   3 |        7 |   5 |   0 |       13.7 |    6.7 |    36.4% | $0.26 |    $0.11 |     1.6 |
|   4 | codex  |        2 |   0 |        7 |   4 |   1 |        9.3 |    2.3 |    26.4% | $0.22 |    $0.15 |     1.4 |
|   5 | codex  |        3 |   1 |        8 |   5 |   0 |       16.0 |    8.0 |    27.8% | $0.25 |    $0.16 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       16.0 |    8.0 |    27.8% |       – |
| all sources | Chao2     |         5 |        8 |        5.0 |    8.0 |    27.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                                                 | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Bounded glow's shimmer flashes when playback loops                                    | apps/playground/src/blits/presets/bounded-glow.ts:7 (c)                               |     1 |     3 | medium   |
| D2  | Logo's rainbow jumps in hue when playback loops                                       | apps/playground/src/blits/presets/logo.ts:90 (c)                                      |     1 |     5 | medium   |
| D3  | Marks and hits shows a false opacity contribution for the event counter               | apps/playground/src/blits/presets/marks-hits.ts:109 (c)                               |     1 |     1 | low      |
| D4  | The anchors preset’s earliest-end example starts 100 ms after the winning voice ends. | apps/playground/src/blits/presets/anchors.ts:64 (c)                                   |     2 |     1 | low      |
| D5  | The logo rainbow changes hue abruptly as hover fades in or out.                       | apps/playground/src/blits/presets/logo.ts:87 (logo composition)                       |     3 |     3 | medium   |
| D6  | The bounded glow tint snaps on and off inside its eased radius.                       | apps/playground/src/blits/presets/bounded-glow.ts:42 (bounded glow composition)       |     3 |     1 | low      |
| D7  | The freeze handover drops the rise color abruptly during its fade.                    | apps/playground/src/blits/presets/freeze-handover.ts:28 (freeze handover composition) |     3 |     1 | low      |
| D8  | The logo halo omits the rail's hue shift.                                             | apps/playground/src/blits/presets/logo.ts:108 (halo voice)                            |     5 |     1 | low      |
