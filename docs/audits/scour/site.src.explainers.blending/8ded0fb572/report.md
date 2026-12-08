# site.src.explainers.blending: saturation

Repeated blind reviews of the area `site.src.explainers.blending` (6 files, 578 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.29). The next defect should cost about $2.01. `skulkr scour report site.src.explainers.blending` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.21 |    $0.03 |     1.6 |
|   2 | codex  |        9 |   2 |       10 |   3 |   7 |       10.3 |    0.3 |     3.1% | $0.28 |    $0.05 |     2.1 |
|   3 | codex  |        9 |   0 |       10 |   1 |   2 |       10.2 |    0.2 |     1.3% | $0.25 |    $0.07 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       10 |       10.2 |    0.2 |     1.3% |       – |
| all sources | Chao2     |         3 |       10 |        3.0 |    0.2 |     1.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                     | where                                                                                                                                                                                                                | first | codex | severity |
|-----|----------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | All four explainers advance a playback clock outside blits                 | site/src/explainers/blending/Blend.tsx:71 (Blend), site/src/explainers/blending/Fade.tsx:64 (Fade), site/src/explainers/blending/Handover.tsx:73 (Handover), site/src/explainers/blending/Retarget.tsx:67 (Retarget) |     1 |     1 | medium   |
| D2  | The blend pointer animates independently of the pose drawn beneath it      | site/src/explainers/blending/Blend.tsx:109 (Blend)                                                                                                                                                                   |     1 |     3 | medium   |
| D3  | Late fade settings prevent the wave from finishing its fade-out            | site/src/explainers/blending/Fade.tsx:24 (Fade)                                                                                                                                                                      |     1 |     3 | medium   |
| D4  | Retarget briefly adds both positions before the cut                        | site/src/explainers/blending/Retarget.tsx:55 (retargetScene)                                                                                                                                                         |     1 |     3 | medium   |
| D5  | Blend stop names are clipped on narrow screens                             | site/src/explainers/blending/Blend.tsx:126 (Blend)                                                                                                                                                                   |     1 |     3 | medium   |
| D6  | Retarget target captions are clipped on narrow screens                     | site/src/explainers/blending/Retarget.tsx:109 (Retarget)                                                                                                                                                             |     1 |     3 | medium   |
| D7  | Timeline annotations run off the canvas near the end                       | site/src/explainers/blending/shared.ts:45 (timeline)                                                                                                                                                                 |     1 |     3 | medium   |
| D8  | Handover draws the fade and deadline captions on top of each other         | site/src/explainers/blending/shared.ts:37 (timeline)                                                                                                                                                                 |     1 |     3 | medium   |
| D9  | The retargeted dot jumps back to zero before the run ends.                 | site/src/explainers/blending/Retarget.tsx:54 (retargetScene)                                                                                                                                                         |     2 |     2 | medium   |
| D10 | The Handover caption promises a downward motion the ramp does not produce. | site/src/explainers/blending/Handover.tsx:83 (Handover)                                                                                                                                                              |     2 |     2 | low      |
